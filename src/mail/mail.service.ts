import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Envío de correo por la API HTTP de Brevo (puerto 443).
// Render bloquea los puertos SMTP (25, 465, 587) en el plan gratuito,
// por eso ya no se usa nodemailer/SMTP.
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async enviarCorreoRecuperacion(destino: string, urlReset: string): Promise<void> {
    const apiKey = this.config.get<string>('BREVO_API_KEY');
    const remitente = this.config.get<string>('BREVO_SENDER_EMAIL');

    if (!apiKey || !remitente) {
      this.logger.error('Faltan BREVO_API_KEY o BREVO_SENDER_EMAIL en las variables de entorno');
      return;
    }

    try {
      const respuesta = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': apiKey,
        },
        body: JSON.stringify({
          sender: { name: 'Daemon Fitness', email: remitente },
          to: [{ email: destino }],
          subject: 'Recuperación de contraseña - Daemon Fitness',
          htmlContent: `
            <p>Recibimos una solicitud para restablecer tu contraseña.</p>
            <p><a href="${urlReset}">Haz click aquí para crear una nueva contraseña</a></p>
            <p>Este enlace expira en 1 hora. Si no solicitaste esto, ignora este correo.</p>
          `,
        }),
      });

      if (!respuesta.ok) {
        const detalle = await respuesta.text();
        this.logger.error(`Brevo rechazó el envío (${respuesta.status}): ${detalle}`);
        return;
      }

      this.logger.log(`Correo de recuperación enviado a ${destino}`);
    } catch (error) {
      this.logger.error(`No se pudo contactar a Brevo: ${(error as Error).message}`);
    }
  }
}