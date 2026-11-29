using System.Net;
using System.Text.RegularExpressions;
using kind_closet.Services.Interfaces;

namespace kind_closet.Services.Implementations;

public partial class InputSanitizer : IInputSanitizer
{
    [GeneratedRegex(@"<\s*(script|iframe|object|embed|style|svg)[^>]*>.*?<\s*/\s*\1\s*>", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex DangerousBlockRegex();

    [GeneratedRegex(@"<[^>]+>", RegexOptions.Singleline)]
    private static partial Regex HtmlTagRegex();

    [GeneratedRegex(@"(javascript\s*:|vbscript\s*:|data\s*:\s*text/html|on\w+\s*=)", RegexOptions.IgnoreCase)]
    private static partial Regex XssVectorRegex();

    public bool ContainsDangerousHtml(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return false;

        var decoded = WebUtility.HtmlDecode(input);
        return DangerousBlockRegex().IsMatch(decoded)
               || HtmlTagRegex().IsMatch(decoded)
               || XssVectorRegex().IsMatch(decoded);
    }

    public string SanitizePlainText(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return string.Empty;

        var decoded = WebUtility.HtmlDecode(input);
        var withoutBlocks = DangerousBlockRegex().Replace(decoded, string.Empty);
        var withoutTags = HtmlTagRegex().Replace(withoutBlocks, string.Empty);
        var withoutVectors = XssVectorRegex().Replace(withoutTags, string.Empty);

        return withoutVectors.Trim();
    }
}