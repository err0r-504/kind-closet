using System.Net;
using System.Net.Mail;
using kind_closet.Services.Interfaces;

namespace kind_closet.Services.Implementations;

public class SmtpEmailService(IConfiguration config, ILogger<SmtpEmailService> logger) : IEmailService
{
    public async Task SendAsync(string toEmail, string subject, string htmlBody, CancellationToken ct = default)
    {
        var host = config["Email:SmtpHost"];
        if (string.IsNullOrWhiteSpace(host))
        {
            logger.LogWarning(
                "SMTP не настроен. Имитация отправки письма -> To: {To} | Subject: {Subject} | Body: {Body}",
                toEmail, subject, htmlBody);
            return;
        }

        var port = config.GetValue<int?>("Email:SmtpPort") ?? 1025;
        var from = config["Email:FromAddress"] ?? "noreply@kindcloset.ru";
        var username = config["Email:Username"];
        var password = config["Email:Password"];
        var enableSsl = config.GetValue<bool>("Email:EnableSsl");

        using var message = new MailMessage(from, toEmail, subject, htmlBody) { IsBodyHtml = true };
        using var client = new SmtpClient(host, port) { EnableSsl = enableSsl };

        if (!string.IsNullOrWhiteSpace(username))
            client.Credentials = new NetworkCredential(username, password);

        await client.SendMailAsync(message, ct);
        logger.LogInformation("Письмо '{Subject}' отправлено на {To}", subject, toEmail);
    }
}