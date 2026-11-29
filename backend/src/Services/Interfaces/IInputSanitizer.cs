namespace kind_closet.Services.Interfaces;

public interface IInputSanitizer
{
    string SanitizePlainText(string? input);
    bool ContainsDangerousHtml(string? input);
}