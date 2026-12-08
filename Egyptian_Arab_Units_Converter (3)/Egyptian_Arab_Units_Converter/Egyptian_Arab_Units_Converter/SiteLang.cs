using System;
using System.Collections.Generic;
using System.Web;
using Newtonsoft.Json;

namespace Egyptian_Arab_Units_Converter
{
    /// <summary>
    /// Language state + translation lookup.
    /// Language is stored on the session and can be forced with ?lang=ar|en.
    /// </summary>
    public static class SiteLang
    {
        public const string SessionKey = "lang";

        public static string Current
        {
            get
            {
                var ctx = HttpContext.Current;
                if (ctx == null) return "ar";

                var q = ctx.Request.QueryString["lang"];
                if (!string.IsNullOrEmpty(q))
                {
                    var v = q.ToLowerInvariant().StartsWith("en") ? "en" : "ar";
                    ctx.Session[SessionKey] = v;
                    return v;
                }

                var s = ctx.Session[SessionKey] as string;
                if (!string.IsNullOrEmpty(s)) return s;

                var accept = ctx.Request.UserLanguages;
                if (accept != null && accept.Length > 0 &&
                    accept[0].ToLowerInvariant().StartsWith("en"))
                    return "en";

                return "ar";
            }
        }

        public static bool IsRtl => Current == "ar";

        public static string T(string key)
        {
            if (string.IsNullOrEmpty(key)) return "";
            var table = Current == "en" ? En : Ar;
            string val;
            if (table.TryGetValue(key, out val)) return val;
            if (Ar.TryGetValue(key, out val)) return val;
            return key;
        }

        /// <summary>
        /// All strings of the current language as a JSON object, safe to embed in a script block.
        /// The browser-side calculator (Scripts/gold-calc.js) reads it from window.GC_I18N.
        /// </summary>
        public static string ToJson()
        {
            var merged = new Dictionary<string, string>(Ar, StringComparer.OrdinalIgnoreCase);
            if (Current == "en")
                foreach (var kv in En) merged[kv.Key] = kv.Value;

            return JsonConvert.SerializeObject(merged, new JsonSerializerSettings
            {
                StringEscapeHandling = StringEscapeHandling.EscapeHtml
            });
        }

        // =====================  ARABIC =====================
        private static readonly Dictionary<string, string> Ar =
            new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            // Shell
            { "SiteTitle",       "حاسبة الذهب والعملات" },
            { "SiteTag",         "ذهب • مصنعية • عملات" },
            { "Home",            "الرئيسية" },
            { "SwitchLang",      "تغيير اللغة" },
            { "FooterTitle",     "عن الحاسبة" },
            { "FooterDesc",      "أسعار الذهب والعملات بتتحدث تلقائياً من الإنترنت، وحاسبة الذهب بتضيف المصنعية والدمغة علشان تعرف السعر الحقيقي قبل ما تروح للصايغ. الحسابات بتتم على جهازك من غير قاعدة بيانات." },
            { "FooterDisclaimer","الأرقام للاسترشاد فقط، وسعر الصايغ أو البنك هو المرجع النهائي." },
            { "FxCredit",        "أسعار الصرف من" },
            { "GoldCredit",      "سعر الذهب العالمي من" },
            { "Rights",          "جميع الحقوق محفوظة" },

            // Page + status
            { "PageTitle",       "حاسبة الذهب والعملات السريعة" },
            { "PageSub",         "اعرف السعر الحقيقي للقطعة بالمصنعية والدمغة قبل ما تروح للصايغ، وحوّل أي عملة للجنيه بأسعار محدّثة." },
            { "LiveTitle",       "أسعار مباشرة" },
            { "RefreshBtn",      "تحديث الأسعار" },
            { "RefreshBusy",     "جاري التحديث…" },
            { "SrcGold",         "الذهب" },
            { "SrcFx",           "العملات" },
            { "SrcSaved",        "آخر سعر محفوظ" },
            { "SrcNone",         "غير متاح" },
            { "StatusOffline",   "تعذر جلب الأسعار. تأكد من الاتصال واضغط تحديث." },
            { "TabGold",         "الذهب" },
            { "TabCur",          "العملات" },

            // Gold tab
            { "PriceBoardTitle", "أسعار الذهب في مصر اليوم" },
            { "PremLabel",       "علاوة السوق المصري (%)" },
            { "PremHint",        "فرق سعر الذهب في مصر عن السعر العالمي. حوالي 2.5% في ديسمبر 2026، عدّلها لو اختلفت." },
            { "ManualSwitch",    "تعديل يدوي (سعر الصايغ)" },
            { "Karat24",         "عيار 24" },
            { "Karat21",         "عيار 21" },
            { "Karat18",         "عيار 18" },
            { "UnitPerGram",     "جنيه / جرام" },
            { "UnitPerPound",    "جنيه / للجنيه الواحد" },
            { "OptPound",        "جنيه ذهب" },
            { "PoundSub",        "8 جم عيار 21" },
            { "HintLocked",      "الأسعار مثبّتة وبتتحدث تلقائياً: سعر الأونصة العالمي × سعر الدولار × علاوة السوق المصري. هي تقدير قريب من سعر السوق المصري، وسعر الصايغ هو المرجع، فعّل التعديل اليدوي لو عايز تكتبه." },
            { "HintManual",      "التعديل اليدوي شغّال: اكتب سعر الجرام اللي قاله الصايغ، وهيتحفظ على جهازك." },
            { "HintNoGold",      "مفيش سعر ذهب متاح دلوقتي. اكتب سعر الجرام يدوياً أو اضغط تحديث الأسعار." },
            { "CalcTitle",       "احسب قطعتك" },
            { "ItemType",        "النوع" },
            { "WeightGrams",     "الوزن (جرام)" },
            { "PoundCount",      "عدد الجنيهات" },
            { "MakingPerGram",   "المصنعية (جنيه للجرام)" },
            { "StampPerGram",    "الدمغة (جنيه للجرام)" },
            { "FeesHint",        "اسأل الصايغ عن المصنعية والدمغة للجرام وسجّلها هنا، وهتتحفظ لآخر مرة." },
            { "ResGold",         "ثمن الذهب" },
            { "ResMaking",       "المصنعية" },
            { "ResStamp",        "الدمغة" },
            { "ResTotal",        "الإجمالي الفعلي" },
            { "ResPerGram",      "متوسط الجرام شامل المصنعية والدمغة" },
            { "ResExtra",        "المصنعية والدمغة من ثمن الذهب" },
            { "NeedWeight",      "اكتب الوزن علشان يظهر الإجمالي." },
            { "NeedPrice",       "سعر الجرام لـ {karat} مش متاح. اضغط تحديث أو فعّل التعديل اليدوي." },
            { "BadNumber",       "اكتب رقماً صحيحاً." },

            // Currency tab
            { "PopularTitle",    "العملات الأكثر شيوعاً" },
            { "PopularSub",      "سعر الوحدة الواحدة بالجنيه المصري. اضغط على أي عملة لتحويلها." },
            { "ConvTitle",       "محوّل العملات" },
            { "CurAmount",       "المبلغ" },
            { "From",            "من" },
            { "To",              "إلى" },
            { "GrpPopular",      "الأكثر شيوعاً" },
            { "GrpAll",          "كل العملات" },
            { "Swap",            "تبديل" },
            { "NeedAmount",      "اكتب المبلغ علشان تظهر النتيجة." },
            { "NeedRates",       "أسعار الصرف لسه ما اتحمّلتش. تأكد من الاتصال واضغط تحديث الأسعار." },
            { "FxNote",          "أسعار الصرف رسمية تقريبية وبتتحدث يومياً، وممكن تختلف عن سعر البنك أو السوق." },

            // Common
            { "EGP",             "جنيه" },
            { "GramUnit",        "جم" },
            { "PrivacyNote",     "الأسعار بتتجاب من مواقع أسعار عامة، والحسابات بتتم على جهازك من غير قاعدة بيانات، والوزن والمبالغ اللي بتكتبها مش بتتبعت لأي مكان." },
            { "WipeBtn",         "مسح البيانات المحفوظة" },
            { "WipeConfirm",     "مسح البيانات المحفوظة على هذا الجهاز؟" },
        };

        // =====================  ENGLISH =====================
        private static readonly Dictionary<string, string> En =
            new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            // Shell
            { "SiteTitle",       "Gold & Currency Calculator" },
            { "SiteTag",         "Gold • Making • Currencies" },
            { "Home",            "Home" },
            { "SwitchLang",      "Switch language" },
            { "FooterTitle",     "About this calculator" },
            { "FooterDesc",      "Gold and currency prices update automatically from the internet, and the gold calculator adds making and stamp charges so you know the real price before visiting the jeweler. Everything is calculated on your device — no database." },
            { "FooterDisclaimer","Figures are indicative only; your jeweler's or bank's price is the final reference." },
            { "FxCredit",        "Exchange rates by" },
            { "GoldCredit",      "International gold price by" },
            { "Rights",          "All rights reserved" },

            // Page + status
            { "PageTitle",       "Gold & Currency Quick Calculator" },
            { "PageSub",         "See the real price of a piece — with making and stamp charges — before you visit the jeweler, and convert any currency to EGP with up-to-date rates." },
            { "LiveTitle",       "Live prices" },
            { "RefreshBtn",      "Refresh prices" },
            { "RefreshBusy",     "Updating…" },
            { "SrcGold",         "Gold" },
            { "SrcFx",           "Currencies" },
            { "SrcSaved",        "Last saved price" },
            { "SrcNone",         "Unavailable" },
            { "StatusOffline",   "Couldn't fetch prices. Check your connection and tap Refresh." },
            { "TabGold",         "Gold" },
            { "TabCur",          "Currencies" },

            // Gold tab
            { "PriceBoardTitle", "Today's gold prices in Egypt" },
            { "PremLabel",       "Egypt market premium (%)" },
            { "PremHint",        "How much Egyptian gold trades above the world price. About 2.5% in December 2026 — adjust it if it changes." },
            { "ManualSwitch",    "Manual edit (jeweler's price)" },
            { "Karat24",         "24K" },
            { "Karat21",         "21K" },
            { "Karat18",         "18K" },
            { "UnitPerGram",     "EGP / gram" },
            { "UnitPerPound",    "EGP / one pound" },
            { "OptPound",        "Gold pound" },
            { "PoundSub",        "8 g of 21K" },
            { "HintLocked",      "Prices are fixed and update automatically: world ounce price × the USD rate × the Egypt market premium. This is a close estimate of the Egyptian market price; your jeweler's price is the reference, so turn on manual edit to type it." },
            { "HintManual",      "Manual edit is on: type the gram price your jeweler quoted. It is saved on this device." },
            { "HintNoGold",      "No gold price is available right now. Type the gram price manually or tap Refresh prices." },
            { "CalcTitle",       "Calculate your piece" },
            { "ItemType",        "Type" },
            { "WeightGrams",     "Weight (g)" },
            { "PoundCount",      "Number of pounds" },
            { "MakingPerGram",   "Making charge (EGP per gram)" },
            { "StampPerGram",    "Stamp charge (EGP per gram)" },
            { "FeesHint",        "Ask the jeweler for the making and stamp charge per gram and enter them here; they are remembered for next time." },
            { "ResGold",         "Gold value" },
            { "ResMaking",       "Making charge" },
            { "ResStamp",        "Stamp charge" },
            { "ResTotal",        "Real total" },
            { "ResPerGram",      "Average per gram incl. making & stamp" },
            { "ResExtra",        "Making + stamp as % of gold value" },
            { "NeedWeight",      "Enter the weight to see the total." },
            { "NeedPrice",       "The gram price for {karat} isn't available. Tap Refresh or turn on manual edit." },
            { "BadNumber",       "Please enter a valid number." },

            // Currency tab
            { "PopularTitle",    "Most popular currencies" },
            { "PopularSub",      "Value of one unit in Egyptian pounds. Tap a currency to convert it." },
            { "ConvTitle",       "Currency converter" },
            { "CurAmount",       "Amount" },
            { "From",            "From" },
            { "To",              "To" },
            { "GrpPopular",      "Most popular" },
            { "GrpAll",          "All currencies" },
            { "Swap",            "Swap" },
            { "NeedAmount",      "Enter an amount to see the result." },
            { "NeedRates",       "Exchange rates haven't loaded yet. Check your connection and tap Refresh prices." },
            { "FxNote",          "Rates are approximate official rates, updated daily, and may differ from your bank or the market." },

            // Common
            { "EGP",             "EGP" },
            { "GramUnit",        "g" },
            { "PrivacyNote",     "Prices come from public price services; calculations run on your device with no database, and the weights and amounts you type are never sent anywhere." },
            { "WipeBtn",         "Clear saved data" },
            { "WipeConfirm",     "Clear the data saved on this device?" },
        };
    }
}