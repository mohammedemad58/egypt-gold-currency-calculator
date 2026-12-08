/* Gold (Masna'eya) & Currency Quick Calculator  -  v2
   - Two tabs: Gold / Currencies.
   - Prices are loaded automatically from free public APIs and shown LOCKED (fixed).
     Gold can optionally be switched to manual so the user can type the sayegh's own price.
   - Last good prices are cached in localStorage and used if the network fails.
   - No database; weights and amounts are never stored or sent anywhere. */
(function () {
    "use strict";

    var STORE_KEY = "goldcalc.v2";
    var OUNCE_G = 31.1035;                 // grams in one troy ounce
    var POUND_G = 8;                       // Egyptian gold pound = 8 g of 21K
    var DEFAULT_PREMIUM = 2.5;             // Egypt local gold premium over the world price, in % (editable by the user)
    var FRESH_MS = 30 * 60 * 1000;         // cached prices younger than this are not re-fetched on load
    var FX_URL = "https://open.er-api.com/v6/latest/USD";
    var GOLD_URL = "https://api.gold-api.com/price/XAU";
    var POPULAR = ["USD", "EUR", "SAR", "AED", "GBP", "KWD", "QAR", "TRY"];   // shown first, in this order

    var LANG = document.documentElement.getAttribute("lang") === "en" ? "en" : "ar";
    var I18N = window.GC_I18N || {};

    function $(id) { return document.getElementById(id); }

    function t(key, vars) {
        var s = I18N[key];
        if (s === undefined || s === null) s = key;
        if (vars) {
            for (var k in vars) {
                if (Object.prototype.hasOwnProperty.call(vars, k)) s = s.split("{" + k + "}").join(vars[k]);
            }
        }
        return s;
    }

    function esc(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    /* ---------- numbers ---------- */

    // Accepts Arabic-Indic digits, Arabic decimal separator, and thousands separators.
    function normalize(s) {
        var out = "";
        s = String(s === undefined || s === null ? "" : s).replace(/^\s+|\s+$/g, "");
        for (var i = 0; i < s.length; i++) {
            var c = s.charCodeAt(i), ch = s.charAt(i);
            if (c >= 0x660 && c <= 0x669) out += String(c - 0x660);
            else if (c >= 0x6F0 && c <= 0x6F9) out += String(c - 0x6F0);
            else if (c === 0x66B) out += ".";
            else if (c === 0x66C || c === 0x60C || c === 0xA0 || ch === "," || ch === " ") continue;
            else out += ch;
        }
        return out;
    }

    // -> { empty, ok, v }
    function readNum(el) {
        var s = normalize(el.value);
        if (s === "") return { empty: true, ok: false, v: 0 };
        if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return { empty: false, ok: false, v: 0 };
        var v = parseFloat(s);
        return { empty: false, ok: isFinite(v) && v >= 0, v: v };
    }

    var formatters = {};
    function fmt(n, min, max) {
        if (min === undefined) min = 2;
        if (max === undefined) max = min;
        var k = min + "-" + max;
        if (!formatters[k]) {
            formatters[k] = new Intl.NumberFormat("en-US", { minimumFractionDigits: min, maximumFractionDigits: max });
        }
        return formatters[k].format(n);
    }

    function round(n, d) { var m = Math.pow(10, d); return Math.round(n * m) / m; }
    function plain(n) { return round(n, 2).toFixed(2); }

    function markBad(el, bad) {
        if (bad) el.classList.add("bad"); else el.classList.remove("bad");
        el.setAttribute("aria-invalid", bad ? "true" : "false");
    }

    function two(n) { return n < 10 ? "0" + n : String(n); }
    function stamp(ts) {
        var d = new Date(ts);
        return two(d.getDate()) + "/" + two(d.getMonth() + 1) + " " + two(d.getHours()) + ":" + two(d.getMinutes());
    }

    /* ---------- currency names (built into the browser, no table to maintain) ---------- */

    var displayNames = null;
    try { displayNames = new Intl.DisplayNames([LANG], { type: "currency" }); } catch (e) { displayNames = null; }
    function cname(code) {
        try { return (displayNames && displayNames.of(code)) || code; } catch (e) { return code; }
    }

    /* ---------- storage ---------- */

    function loadStore() {
        try {
            var raw = window.localStorage.getItem(STORE_KEY);
            var o = raw ? JSON.parse(raw) : {};
            return (o && typeof o === "object") ? o : {};
        } catch (e) { return {}; }
    }

    function saveStore(o) {
        try { window.localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) { /* storage may be blocked */ }
    }

    // Keep only positive numeric rates; require EGP and USD to be present.
    function cleanRates(obj) {
        if (!obj || typeof obj !== "object") return null;
        var out = {}, any = false;
        for (var c in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, c) && /^[A-Z]{3}$/.test(c)) {
                var v = Number(obj[c]);
                if (isFinite(v) && v > 0) { out[c] = v; any = true; }
            }
        }
        return (any && out.EGP > 0 && out.USD > 0) ? out : null;
    }

    var saved = loadStore();

    var state = {
        tab: saved.tab === "currency" ? "currency" : "gold",
        manual: saved.manual === true,
        mp: (saved.mp && typeof saved.mp === "object") ? saved.mp : {},   // manual gram prices by karat
        fx: null, fxT: 0, fxSrc: "none",           // src: ok | cached | none
        gold: null, goldT: 0, goldSrc: "none",     // gold = USD per troy ounce
        busy: false
    };

    (function loadCache() {
        var fx = saved.fx && cleanRates(saved.fx.rates);
        if (fx) { state.fx = fx; state.fxT = Number(saved.fx.t) || 0; state.fxSrc = "cached"; }
        var oz = saved.gold ? Number(saved.gold.oz) : NaN;
        if (isFinite(oz) && oz > 0) { state.gold = oz; state.goldT = Number(saved.gold.t) || 0; state.goldSrc = "cached"; }
    })();

    function persist() {
        var o = {
            tab: state.tab, manual: state.manual, mp: state.mp,
            type: $("itemType").value, mk: $("itemMaking").value, dm: $("itemStamp").value, prem: $("premInp").value,
            cf: $("curFrom").value, ct: $("curTo").value
        };
        if (state.fx) o.fx = { t: state.fxT, rates: state.fx };
        if (state.gold) o.gold = { t: state.goldT, oz: state.gold };
        saveStore(o);
    }

    /* ---------- derived prices ---------- */

    // EGP value of 1 unit of `code` (null when unknown).
    function egpPer(code) {
        if (code === "EGP") return 1;
        if (!state.fx || !(state.fx[code] > 0)) return null;
        return state.fx.EGP / state.fx[code];
    }

    // Egypt market premium over the world price, in percent (read from the premium field).
    function premiumPct() {
        var p = readNum($("premInp"));
        return (p.ok && p.v <= 50) ? p.v : 0;
    }

    // EGP per gram of 24K in the Egyptian market:
    // world spot (USD/oz) -> USD/gram x official USD rate x (1 + local premium).
    function gram24() {
        var usd = egpPer("USD");
        return (state.gold && usd) ? (state.gold / OUNCE_G) * usd * (1 + premiumPct() / 100) : null;
    }

    /* ---------- tabs ---------- */

    function selectTab(name, focus) {
        state.tab = name === "currency" ? "currency" : "gold";
        var tabs = { gold: [$("tabGold"), $("panelGold")], currency: [$("tabCur"), $("panelCur")] };
        for (var key in tabs) {
            var on = key === state.tab;
            tabs[key][0].setAttribute("aria-selected", on ? "true" : "false");
            tabs[key][0].setAttribute("tabindex", on ? "0" : "-1");
            tabs[key][1].hidden = !on;
        }
        if (focus) tabs[state.tab][0].focus();
        try { window.history.replaceState(null, "", "#" + state.tab); } catch (e) { }
        persist();
    }

    /* ---------- gold: price board ---------- */

    function applyPrices() {
        var g24 = gram24();
        var forced = g24 === null;                   // no price data at all -> user must type
        var eff = state.manual || forced;
        var board = $("pboard"), karats = [24, 21, 18];

        if (eff) board.classList.add("manual"); else board.classList.remove("manual");
        $("manualGold").checked = eff;
        $("manualGold").disabled = forced;
        $("premInp").disabled = eff;
        $("hintLocked").hidden = eff;
        $("hintManual").hidden = !(eff && !forced);
        $("hintNoGold").hidden = !forced;

        for (var i = 0; i < karats.length; i++) {
            var k = karats[i], el = $("p" + k);
            el.readOnly = !eff;
            if (eff) {
                if (document.activeElement !== el) el.value = state.mp[k] !== undefined ? state.mp[k] : "";
            } else {
                el.value = fmt(g24 * k / 24);
            }
        }
    }

    function onPriceInput(k) {
        if (!$("pboard").classList.contains("manual")) return;
        state.mp[k] = $("p" + k).value;
    }

    function onManualToggle() {
        state.manual = $("manualGold").checked;
        if (state.manual) {
            // start from today's fixed prices so the user only has to tweak them
            var g24 = gram24();
            if (g24 !== null) { state.mp = { 24: plain(g24), 21: plain(g24 * 21 / 24), 18: plain(g24 * 18 / 24) }; }
        }
        renderAll();
        persist();
    }

    /* ---------- gold: calculator ---------- */

    function karatOf(type) { return type === "pound" ? 21 : parseInt(type, 10); }

    function row(label, val, cls) {
        return "<tr" + (cls ? " class='" + cls + "'" : "") + "><td>" + label + "</td><td><bdi>" +
            val + "</bdi> " + t("EGP") + "</td></tr>";
    }

    function setNote(el, msg) {
        el.className = "out out-empty";
        el.innerHTML = msg;
    }

    function renderGold() {
        applyPrices();

        var type = $("itemType").value;
        var isPound = type === "pound";
        var k = karatOf(type);
        var out = $("goldResult");

        $("lblWeight").textContent = t(isPound ? "PoundCount" : "WeightGrams");

        var p24 = readNum($("p24")), p21 = readNum($("p21")), p18 = readNum($("p18"));
        var pr = readNum($("premInp"));
        markBad($("premInp"), !pr.empty && (!pr.ok || pr.v > 50));
        markBad($("p24"), !p24.empty && !p24.ok);
        markBad($("p21"), !p21.empty && !p21.ok);
        markBad($("p18"), !p18.empty && !p18.ok);

        $("poundPrice").innerHTML = (p21.ok && p21.v > 0) ? "<bdi>" + fmt(p21.v * POUND_G) + "</bdi>" : "\u2014";

        var price = k === 24 ? p24 : (k === 18 ? p18 : p21);
        var w = readNum($("itemWeight"));
        var mk = readNum($("itemMaking"));
        var dm = readNum($("itemStamp"));

        markBad($("itemWeight"), !w.empty && (!w.ok || w.v <= 0));
        markBad($("itemMaking"), !mk.empty && !mk.ok);
        markBad($("itemStamp"), !dm.empty && !dm.ok);

        if (w.empty) { setNote(out, t("NeedWeight")); return; }
        if (!w.ok || w.v <= 0 || (!mk.empty && !mk.ok) || (!dm.empty && !dm.ok)) { setNote(out, t("BadNumber")); return; }
        if (!price.ok || price.v <= 0) { setNote(out, t("NeedPrice", { karat: t("Karat" + k) })); return; }

        var grams = isPound ? w.v * POUND_G : w.v;
        var goldVal = grams * price.v;
        var mkTot = grams * (mk.ok ? mk.v : 0);
        var dmTot = grams * (dm.ok ? dm.v : 0);
        var total = goldVal + mkTot + dmTot;
        var perGram = total / grams;
        var extraPct = goldVal > 0 ? ((mkTot + dmTot) / goldVal) * 100 : 0;

        var goldLabel = t("ResGold") + " (" + fmt(grams, 0, 3) + " " + t("GramUnit") + " " + t("Karat" + k) + ")";

        out.className = "out";
        out.innerHTML =
            "<div class='total-big'><span>" + t("ResTotal") + "</span><b><bdi>" + fmt(total) + "</bdi> " + t("EGP") + "</b></div>" +
            "<table class='sum'>" +
            row(goldLabel, fmt(goldVal)) +
            row(t("ResMaking"), fmt(mkTot)) +
            row(t("ResStamp"), fmt(dmTot)) +
            "</table>" +
            "<div class='mini'>" + t("ResPerGram") + ": <bdi>" + fmt(perGram) + "</bdi> " + t("EGP") + "</div>" +
            "<div class='mini'>" + t("ResExtra") + ": <bdi>" + fmt(extraPct, 1) + "%</bdi></div>";
    }

    /* ---------- currencies ---------- */

    function currencyCodes() {
        var set = { EGP: 1 }, i, c;
        for (i = 0; i < POPULAR.length; i++) if (!state.fx || state.fx[POPULAR[i]] > 0) set[POPULAR[i]] = 1;
        if (state.fx) for (c in state.fx) if (Object.prototype.hasOwnProperty.call(state.fx, c)) set[c] = 1;

        var top = ["EGP"].concat(POPULAR).filter(function (x) { return set[x]; });
        var rest = Object.keys(set).filter(function (x) { return top.indexOf(x) === -1; }).sort();
        return { top: top, rest: rest };
    }

    function optionsHtml(list) {
        var h = "";
        for (var i = 0; i < list.length; i++) {
            h += "<option value='" + list[i] + "'>" + esc(list[i] + " \u2014 " + cname(list[i])) + "</option>";
        }
        return h;
    }

    function buildCurrencySelects() {
        var codes = currencyCodes();
        var html = "<optgroup label='" + esc(t("GrpPopular")) + "'>" + optionsHtml(codes.top) + "</optgroup>" +
            (codes.rest.length ? "<optgroup label='" + esc(t("GrpAll")) + "'>" + optionsHtml(codes.rest) + "</optgroup>" : "");
        var all = codes.top.concat(codes.rest);
        var want = { curFrom: $("curFrom").value || saved.cf || "USD", curTo: $("curTo").value || saved.ct || "EGP" };

        ["curFrom", "curTo"].forEach(function (id) {
            var sel = $(id);
            sel.innerHTML = html;
            sel.value = all.indexOf(want[id]) !== -1 ? want[id] : (id === "curFrom" ? "USD" : "EGP");
        });
    }

    function renderPopular() {
        var from = $("curFrom").value, to = $("curTo").value, h = "";
        for (var i = 0; i < POPULAR.length; i++) {
            var c = POPULAR[i], r = egpPer(c);
            var val = r ? "<bdi>" + fmt(r, 2, r < 1 ? 4 : 2) + "</bdi> " + t("EGP") : "\u2026";
            h += "<button type='button' class='pop-item" + (r ? "" : " sk") + "' data-code='" + c + "' aria-pressed='" +
                (from === c && to === "EGP" ? "true" : "false") + "'" +
                (r ? " title='1 " + c + " = " + fmt(r, 2, 4) + " EGP'" : "") + ">" +
                "<span class='pop-code'>" + c + "</span>" +
                "<span class='pop-name'>" + esc(cname(c)) + "</span>" +
                "<span class='pop-rate'>" + val + "</span></button>";
        }
        $("popGrid").innerHTML = h;
    }

    function renderConverter() {
        var out = $("curResult");
        var amt = readNum($("curAmount"));
        var from = $("curFrom").value, to = $("curTo").value;

        markBad($("curAmount"), !amt.empty && !amt.ok);

        if (amt.empty) { setNote(out, t("NeedAmount")); return; }
        if (!amt.ok) { setNote(out, t("BadNumber")); return; }

        var rf = egpPer(from), rt = egpPer(to);
        if (!rf || !rt) { setNote(out, t("NeedRates")); return; }

        var cross = rf / rt;
        var res = amt.v * cross;

        out.className = "out";
        out.innerHTML =
            "<div class='big-line'><span class='n'><bdi>" + fmt(amt.v) + " " + from + "</bdi></span>" +
            "<span class='eq'>=</span>" +
            "<span class='res'><bdi>" + fmt(res, 2, 2) + " " + to + "</bdi></span></div>" +
            (from === to ? "" : "<div class='mini'><bdi>1 " + from + " = " + fmt(cross, 2, 4) + " " + to + "</bdi></div>");
    }

    /* ---------- status bar + loading ---------- */

    function badge(label, src, ts) {
        var cls = src === "ok" ? "ok" : (src === "cached" ? "stale" : "off");
        var txt = src === "none"
            ? t("SrcNone")
            : (src === "cached" ? t("SrcSaved") + " \u00B7 " : "") + "<bdi>" + stamp(ts) + "</bdi>";
        return "<span class='bd " + cls + "'><i></i>" + label + ": " + txt + "</span>";
    }

    function renderStatus() {
        $("statusBadges").innerHTML = badge(t("SrcGold"), state.goldSrc, state.goldT) + badge(t("SrcFx"), state.fxSrc, state.fxT);
        var bar = $("statusBar");
        if (state.busy) bar.classList.add("loading"); else bar.classList.remove("loading");

        var btn = $("btnRefresh");
        btn.disabled = state.busy;
        btn.textContent = state.busy ? t("RefreshBusy") : t("RefreshBtn");

        var msg = (!state.busy && state.goldSrc === "none" && state.fxSrc === "none") ? t("StatusOffline") : "";
        $("statusMsg").textContent = msg;
        $("statusMsg").hidden = msg === "";
    }

    function fetchJson(url, ms) {
        var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, ms || 10000);
        return fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
            clearTimeout(timer);
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
        }, function (e) { clearTimeout(timer); throw e; });
    }

    function loadAll() {
        if (state.busy) return;
        state.busy = true;
        renderStatus();

        var pFx = fetchJson(FX_URL).then(function (d) {
            var r = (d && d.result === "success") ? cleanRates(d.rates) : null;
            if (!r) throw new Error("bad fx payload");
            state.fx = r; state.fxT = Date.now(); state.fxSrc = "ok";
        }).then(null, function () {
            state.fxSrc = state.fx ? "cached" : "none";
        });

        var pGold = fetchJson(GOLD_URL).then(function (g) {
            var oz = g ? Number(g.price) : NaN;
            if (!isFinite(oz) || oz <= 0) throw new Error("bad gold payload");
            state.gold = oz; state.goldT = Date.now(); state.goldSrc = "ok";
        }).then(null, function () {
            state.goldSrc = state.gold ? "cached" : "none";
        });

        Promise.all([pFx, pGold]).then(function () {
            state.busy = false;
            buildCurrencySelects();
            renderAll();
            persist();
        });
    }

    /* ---------- wiring ---------- */

    function renderAll() {
        renderGold();
        renderPopular();
        renderConverter();
        renderStatus();
    }

    function onChange() { renderAll(); persist(); }

    function restoreInputs() {
        var sel = $("itemType"), i;
        for (i = 0; i < sel.options.length; i++) {
            if (sel.options[i].value === String(saved.type)) { sel.value = String(saved.type); break; }
        }
        if (typeof saved.mk === "string") $("itemMaking").value = saved.mk;
        if (typeof saved.dm === "string") $("itemStamp").value = saved.dm;
        $("premInp").value = typeof saved.prem === "string" ? saved.prem : String(DEFAULT_PREMIUM);
    }

    function init() {
        restoreInputs();
        buildCurrencySelects();

        // plain inputs / selects
        ["itemType", "itemWeight", "itemMaking", "itemStamp", "premInp", "curAmount", "curFrom", "curTo"].forEach(function (id) {
            $(id).addEventListener("input", onChange);
            $(id).addEventListener("change", onChange);
        });

        // manual gram prices (only editable while the switch is on)
        [24, 21, 18].forEach(function (k) {
            $("p" + k).addEventListener("input", function () { onPriceInput(k); onChange(); });
        });
        $("manualGold").addEventListener("change", onManualToggle);

        // tabs
        $("tabGold").addEventListener("click", function () { selectTab("gold"); });
        $("tabCur").addEventListener("click", function () { selectTab("currency"); });
        $("tablist").addEventListener("keydown", function (e) {
            var k = e.key;
            if (k === "ArrowLeft" || k === "ArrowRight") { e.preventDefault(); selectTab(state.tab === "gold" ? "currency" : "gold", true); }
            else if (k === "Home") { e.preventDefault(); selectTab("gold", true); }
            else if (k === "End") { e.preventDefault(); selectTab("currency", true); }
        });

        // popular currency cards
        $("popGrid").addEventListener("click", function (e) {
            var node = e.target;
            while (node && node !== this && !(node.getAttribute && node.getAttribute("data-code"))) node = node.parentNode;
            if (!node || node === this) return;
            $("curFrom").value = node.getAttribute("data-code");
            $("curTo").value = "EGP";
            if (readNum($("curAmount")).empty) $("curAmount").value = "1";
            onChange();
            $("curAmount").focus();
        });

        $("curSwap").addEventListener("click", function () {
            var a = $("curFrom").value;
            $("curFrom").value = $("curTo").value;
            $("curTo").value = a;
            onChange();
        });

        $("btnRefresh").addEventListener("click", loadAll);

        $("btnWipe").addEventListener("click", function () {
            if (!window.confirm(t("WipeConfirm"))) return;
            try { window.localStorage.removeItem(STORE_KEY); } catch (e) { }
            saved = {};
            state.manual = false; state.mp = {};
            state.fx = null; state.fxT = 0; state.fxSrc = "none";
            state.gold = null; state.goldT = 0; state.goldSrc = "none";
            ["itemWeight", "itemMaking", "itemStamp"].forEach(function (id) { $(id).value = ""; });
            $("curAmount").value = "1";
            $("itemType").value = "21";
            $("premInp").value = String(DEFAULT_PREMIUM);
            buildCurrencySelects();
            renderAll();
            loadAll();
        });

        // The master page wraps everything in a WebForms <form>; never post back from here.
        var form = document.getElementById("form1");
        if (form) form.addEventListener("submit", function (e) { e.preventDefault(); });

        var h = (window.location.hash || "").replace("#", "");
        selectTab(h === "currency" || h === "gold" ? h : state.tab);

        // Cached prices younger than FRESH_MS are treated as live; otherwise refresh right away.
        var now = Date.now();
        var fresh = state.fx && state.gold && (now - state.fxT) < FRESH_MS && (now - state.goldT) < FRESH_MS;
        if (fresh) { state.fxSrc = "ok"; state.goldSrc = "ok"; }

        renderAll();
        if (!fresh) loadAll();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
