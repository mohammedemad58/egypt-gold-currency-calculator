<%@ Import Namespace="Egyptian_Arab_Units_Converter" %>
<%@ Page Title="Gold and Currency Quick Calculator" Language="C#" MasterPageFile="~/Site.Master" AutoEventWireup="true" CodeBehind="Default.aspx.cs" Inherits="Egyptian_Arab_Units_Converter._Default" %>
<asp:Content ID="Content1" ContentPlaceHolderID="MainContent" runat="server">

    <section class="page-head">
        <div class="wrap">
            <h1><%= SiteLang.T("PageTitle") %></h1>
            <p><%= SiteLang.T("PageSub") %></p>
        </div>
    </section>

    <div class="wrap block">

        <!-- ===== LIVE STATUS ===== -->
        <div class="card statusbar" id="statusBar">
            <div class="status-main">
                <b><%= SiteLang.T("LiveTitle") %></b>
                <div class="badges" id="statusBadges" aria-live="polite"></div>
                <span class="status-msg" id="statusMsg" hidden></span>
            </div>
            <button type="button" id="btnRefresh" class="btn btn-primary"><%= SiteLang.T("RefreshBtn") %></button>
        </div>

        <!-- ===== TABS ===== -->
        <div class="tabs" id="tablist" role="tablist" aria-label="<%= SiteLang.T("PageTitle") %>">
            <button type="button" class="tab" id="tabGold" role="tab" aria-selected="true" aria-controls="panelGold">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 17h16l-2 3H6z"/><path d="M6 12h12l-1.5 3h-9z"/><path d="M9 7h6l-1 3h-4z"/>
                </svg>
                <span><%= SiteLang.T("TabGold") %></span>
            </button>
            <button type="button" class="tab" id="tabCur" role="tab" aria-selected="false" aria-controls="panelCur" tabindex="-1">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 8h13"/><path d="M13 4l4 4-4 4"/><path d="M20 16H7"/><path d="M11 12l-4 4 4 4"/>
                </svg>
                <span><%= SiteLang.T("TabCur") %></span>
            </button>
        </div>

        <!-- ===== GOLD TAB ===== -->
        <section id="panelGold" role="tabpanel" aria-labelledby="tabGold">

            <div class="card">
                <div class="card-head">
                    <h2><%= SiteLang.T("PriceBoardTitle") %></h2>
                    <label class="switch" for="manualGold">
                        <input type="checkbox" id="manualGold" />
                        <span class="slider" aria-hidden="true"></span>
                        <span class="switch-t"><%= SiteLang.T("ManualSwitch") %></span>
                    </label>
                </div>

                <div class="pboard" id="pboard">
                    <div class="pcard">
                        <div class="pcard-top"><span class="pcard-k"><%= SiteLang.T("Karat24") %></span><span class="lock" aria-hidden="true"></span></div>
                        <input id="p24" class="pinp" type="text" inputmode="decimal" autocomplete="off" readonly="readonly" placeholder="&mdash;" aria-label="<%= SiteLang.T("Karat24") %>" />
                        <div class="pcard-u"><%= SiteLang.T("UnitPerGram") %></div>
                    </div>
                    <div class="pcard">
                        <div class="pcard-top"><span class="pcard-k"><%= SiteLang.T("Karat21") %></span><span class="lock" aria-hidden="true"></span></div>
                        <input id="p21" class="pinp" type="text" inputmode="decimal" autocomplete="off" readonly="readonly" placeholder="&mdash;" aria-label="<%= SiteLang.T("Karat21") %>" />
                        <div class="pcard-u"><%= SiteLang.T("UnitPerGram") %></div>
                    </div>
                    <div class="pcard">
                        <div class="pcard-top"><span class="pcard-k"><%= SiteLang.T("Karat18") %></span><span class="lock" aria-hidden="true"></span></div>
                        <input id="p18" class="pinp" type="text" inputmode="decimal" autocomplete="off" readonly="readonly" placeholder="&mdash;" aria-label="<%= SiteLang.T("Karat18") %>" />
                        <div class="pcard-u"><%= SiteLang.T("UnitPerGram") %></div>
                    </div>
                    <div class="pcard pcard-pound">
                        <div class="pcard-top"><span class="pcard-k"><%= SiteLang.T("OptPound") %></span><span class="pcard-sub"><%= SiteLang.T("PoundSub") %></span></div>
                        <div class="pval" id="poundPrice">&mdash;</div>
                        <div class="pcard-u"><%= SiteLang.T("UnitPerPound") %></div>
                    </div>
                </div>

                <div class="prem-row">
                    <label for="premInp"><%= SiteLang.T("PremLabel") %></label>
                    <span class="prem-in"><input id="premInp" class="inp" type="text" inputmode="decimal" autocomplete="off" value="2.5" /><span>%</span></span>
                    <p class="hint"><%= SiteLang.T("PremHint") %></p>
                </div>

                <p class="hint" id="hintLocked"><%= SiteLang.T("HintLocked") %></p>
                <p class="hint" id="hintManual" hidden><%= SiteLang.T("HintManual") %></p>
                <p class="hint hint-warn" id="hintNoGold" hidden><%= SiteLang.T("HintNoGold") %></p>
            </div>

            <div class="card calc-card">
                <h2><%= SiteLang.T("CalcTitle") %></h2>
                <div class="calc-grid">
                    <div class="calc-form">
                        <div class="grid-2c">
                            <div>
                                <label for="itemType"><%= SiteLang.T("ItemType") %></label>
                                <select id="itemType" class="inp">
                                    <option value="24"><%= SiteLang.T("Karat24") %></option>
                                    <option value="21" selected="selected"><%= SiteLang.T("Karat21") %></option>
                                    <option value="18"><%= SiteLang.T("Karat18") %></option>
                                    <option value="pound"><%= SiteLang.T("OptPound") %></option>
                                </select>
                            </div>
                            <div>
                                <label id="lblWeight" for="itemWeight"><%= SiteLang.T("WeightGrams") %></label>
                                <input id="itemWeight" class="inp" type="text" inputmode="decimal" autocomplete="off" placeholder="10" />
                            </div>
                        </div>
                        <div class="grid-2c">
                            <div>
                                <label for="itemMaking"><%= SiteLang.T("MakingPerGram") %></label>
                                <input id="itemMaking" class="inp" type="text" inputmode="decimal" autocomplete="off" placeholder="0" />
                            </div>
                            <div>
                                <label for="itemStamp"><%= SiteLang.T("StampPerGram") %></label>
                                <input id="itemStamp" class="inp" type="text" inputmode="decimal" autocomplete="off" placeholder="0" />
                            </div>
                        </div>
                        <p class="hint"><%= SiteLang.T("FeesHint") %></p>
                    </div>
                    <div class="calc-res">
                        <div id="goldResult" class="out out-empty" aria-live="polite"></div>
                    </div>
                </div>
            </div>
        </section>

        <!-- ===== CURRENCY TAB ===== -->
        <section id="panelCur" role="tabpanel" aria-labelledby="tabCur" hidden>

            <div class="card">
                <div class="card-head">
                    <h2><%= SiteLang.T("PopularTitle") %></h2>
                </div>
                <p class="hint hint-top"><%= SiteLang.T("PopularSub") %></p>
                <div class="pop" id="popGrid"></div>
            </div>

            <div class="card calc-card">
                <h2><%= SiteLang.T("ConvTitle") %></h2>
                <div class="calc-grid">
                    <div class="calc-form">
                        <label for="curAmount"><%= SiteLang.T("CurAmount") %></label>
                        <input id="curAmount" class="inp inp-lg" type="text" inputmode="decimal" autocomplete="off" value="1" placeholder="100" />
                        <div class="row">
                            <div>
                                <label for="curFrom"><%= SiteLang.T("From") %></label>
                                <select id="curFrom" class="inp"></select>
                            </div>
                            <button type="button" id="curSwap" class="swap" aria-label="<%= SiteLang.T("Swap") %>" title="<%= SiteLang.T("Swap") %>">&#8644;</button>
                            <div>
                                <label for="curTo"><%= SiteLang.T("To") %></label>
                                <select id="curTo" class="inp"></select>
                            </div>
                        </div>
                        <p class="hint"><%= SiteLang.T("FxNote") %></p>
                    </div>
                    <div class="calc-res">
                        <div id="curResult" class="out out-empty" aria-live="polite"></div>
                    </div>
                </div>
            </div>
        </section>

        <div class="foot-note">
            <p class="hint"><%= SiteLang.T("PrivacyNote") %></p>
            <button type="button" id="btnWipe" class="link-btn"><%= SiteLang.T("WipeBtn") %></button>
        </div>
    </div>

    <script>window.GC_I18N = <%= SiteLang.ToJson() %>;</script>
    <script src="<%= ResolveUrl("~/Scripts/gold-calc.js") %>"></script>

</asp:Content>
