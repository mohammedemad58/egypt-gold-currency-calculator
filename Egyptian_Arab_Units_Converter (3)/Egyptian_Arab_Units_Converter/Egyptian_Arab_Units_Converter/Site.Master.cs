using System;
using System.Web;

namespace Egyptian_Arab_Units_Converter
{
    public partial class SiteMaster : System.Web.UI.MasterPage
    {
        protected void Page_Load(object sender, EventArgs e) { }

        // Exposed helpers used in the markup
        protected string Lang => SiteLang.Current;
        protected string IsRtl => SiteLang.IsRtl ? "rtl" : "ltr";
        protected string L(string key) => SiteLang.T(key);

        protected string ToggleUrl()
        {
            var other = SiteLang.IsRtl ? "en" : "ar";
            var q = HttpUtility.ParseQueryString(Request.QueryString.ToString());
            q["lang"] = other;
            return Request.Path + "?" + q.ToString();
        }
    }
}
