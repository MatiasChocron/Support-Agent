# Variables para integrar el bot con Microsoft Teams

- MICROSOFT_APP_ID
  - ID de aplicación (cliente) del registro en Azure AD para el bot. Es un GUID que identifica de forma única a tu bot.

- MICROSOFT_APP_PASSWORD
  - Secreto (client secret) generado en el registro de aplicación de Azure AD. Se usa para autenticar tu bot frente a Teams/Bot Framework.

- MICROSOFT_TENANT_ID
  - ID de inquilino (Tenant) de tu organización de Microsoft 365. Es un GUID que identifica tu tenant.

- PUBLIC_BASE_URL
  - URL pública base donde está accesible tu bot (por ejemplo https://tu-dominio.com o la URL de ngrok). Debe tener certificado TLS válido.

- BOT_MESSAGING_ENDPOINT
  - Endpoint completo del bot para recibir mensajes de Teams/Bot Framework. Ejemplo: https://tu-dominio.com/api/messages.

- BOT_PORT
  - Puerto local donde corre el servidor del bot (útil si expones con ngrok o un proxy inverso desde localhost).

- TEAMS_APP_NAME
  - Nombre visible de la aplicación en Microsoft Teams.

- TEAMS_PUBLISHER_NAME
  - Nombre del publicador/empresa que aparecerá en el catálogo de Teams.

- TEAMS_WEBSITE_URL
  - URL del sitio web del publicador o de la app (informativo en el manifiesto de Teams).

- TEAMS_PRIVACY_URL
  - URL de la política de privacidad (requerida por las directivas de publicación de Teams).

- TEAMS_TERMS_URL
  - URL de los términos de uso (requerida por las directivas de publicación de Teams).

- TEAMS_SCOPES
  - Ámbitos de instalación de la app en Teams. Valores comunes: personal, 	eam, groupchat (separados por comas si usas varios).

- TEAMS_ORG_RESTRICTION
  - 	rue/alse para limitar la instalación a tu organización (interna) o permitir externa.

- TEST_TEAM_ID
  - ID del equipo (Team) de prueba donde instalarás y probarás la app.

- TEST_USER_UPN
  - UPN/correo del usuario de prueba (por ejemplo 
ombre@tu-dominio.com).

- GRAPH_SCOPES
  - Permisos de Microsoft Graph que necesitará el bot (por ejemplo User.Read, Chat.ReadWrite, etc.). Define sólo los necesarios.

- GRAPH_USE_SSO
  - 	rue/alse para habilitar SSO de Teams hacia Microsoft Graph. Requiere configurar el registro de aplicación y los permisos.

- NGROK_AUTH_TOKEN
  - Token de autenticación de ngrok si vas a exponer tu bot localmente con ngrok para pruebas.
