# Instalar Vocero en el servidor de un cliente

Procedimiento para dejar el CRM funcionando para un negocio real: del servidor
vacío al agente contestando por WhatsApp. Una instalación = un negocio.

Vale para la versión **2.18 del fork** (rama `peru/v2.18`). El calendario completo
con el cliente (qué pedirle, en qué orden, cuándo cobra) está en
[`plan-de-implementacion.md`](plan-de-implementacion.md); lo que el producto no
hace, en [`limites.md`](limites.md).

> **Los comandos de este documento son para el servidor (Linux, bash)**, no
> para tu PowerShell. Se conecta por SSH: `ssh usuario@IP-DEL-SERVIDOR`.

## Qué se instala

Desde la 2.0 son **dos piezas** que se levantan juntas con un solo comando:

| Pieza | Qué hace |
|---|---|
| **El CRM** (`app`) | Recibe los mensajes de WhatsApp, guarda todo, muestra la Bandeja, el embudo, las Citas y Resultados. Es lo que ve el dueño |
| **El agente** (`nea`) | Lee cada mensaje que el CRM le pasa, piensa con la IA y contesta a través del CRM. No tiene pantalla ni sale a internet por su cuenta |
| Postgres, respaldo y Caddy | La base de datos, la copia diaria y el https |

Sin el agente, el CRM sigue funcionando como bandeja manual: llegan los
mensajes y contesta una persona.

## Por qué un servidor y no la PC del cliente

Meta envía cada mensaje de WhatsApp a una dirección **https pública**, a toda
hora. Una PC de oficina se apaga, cambia de IP y no tiene dominio, así que los
mensajes se perderían. La instalación va en un **VPS** (un servidor pequeño en
internet) con un dominio apuntando a él.

## El mapa completo

```mermaid
flowchart TD
    A([Cliente dice que sí]) --> B[Antes: reunir lo que hace falta]
    B --> C[Preparar el servidor<br/>Docker, Node, dominio]
    C --> D[Bajar el código y crear el .env]
    D --> E[Levantar todo<br/>docker compose up -d --build]
    E --> F{¿/api/health responde<br/>y nea está arriba?}
    F -- No --> G[Revisar logs] --> E
    F -- Sí --> H[El dueño se registra]
    H --> I[Llave de IA y WhatsApp]
    I --> J[Cargar el negocio:<br/>agente, conocimiento, horarios, marca]
    J --> K[Correr el Laboratorio]
    K --> L{¿Sin rojos?}
    L -- No --> J
    L -- Sí --> M[Recordatorios y equipo]
    M --> N[Encender en modo prueba<br/>solo tu número]
    N --> O[Quitar el modo prueba]
    O --> P([Entregar y respaldar])
```

## 0. Antes de ir con el cliente

Reúne esto; sin alguna de estas piezas te quedas esperando en mitad de la
instalación.

| Qué | Quién lo pone | Nota |
|---|---|---|
| Un VPS con Ubuntu | Tú (o el cliente) | **4 GB de RAM** recomendado: construir la imagen en un servidor de 2 GB puede quedarse sin memoria. Pide la IP y acceso SSH |
| Un dominio o subdominio | El cliente o tú | Ej. `crm.consultorio-lima.pe` |
| Un número de WhatsApp para el agente | El cliente | **No** puede estar en uso en la app de WhatsApp normal. Lo más rápido es un chip nuevo |
| Cuenta de Meta Business con el negocio verificado | El cliente | La verificación puede tardar días: **pídela desde la primera conversación** |
| Tarjeta registrada en la cuenta de WhatsApp, moneda **PEN** | Tú o el cliente | Sin tarjeta, los recordatorios no salen. La moneda no se puede cambiar después |
| Llave de un proveedor de IA | Tú | OpenRouter u otro compatible con OpenAI |
| Sus datos: servicios, precios, horarios, preguntas frecuentes | El cliente | Es lo que hace que el agente sirva |
| Acceso de lectura al repo del fork | Tú | El repo es privado: ver el paso 2 |

## 1. Preparar el servidor

Conéctate por SSH y corre:

```bash
# Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER     # para usar docker sin sudo; cierra y vuelve a abrir la sesión SSH

# Node 22 y pnpm (solo para generar el .env y validarlo)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git
sudo corepack enable

# Firewall: solo SSH y web
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw --force enable
```

**Dominio:** en el panel de DNS, crea un registro **A** del subdominio hacia
la IP del servidor, y espera a que resuelva:

```bash
nslookup crm.consultorio-lima.pe     # debe mostrar la IP del servidor
```

## 2. Bajar el código

El repo es privado, así que el servidor necesita una llave de solo lectura.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/vocero_deploy -N ""
cat ~/.ssh/vocero_deploy.pub
```

Copia esa línea en GitHub: **repo → Settings → Deploy keys → Add deploy key**
(sin marcar «Allow write access»). Luego:

```bash
GIT_SSH_COMMAND='ssh -i ~/.ssh/vocero_deploy' \
  git clone -b peru/v2.18 git@github.com:JEHL22/vocero-crm-peru.git vocero
cd vocero
git config core.sshCommand 'ssh -i ~/.ssh/vocero_deploy'   # para futuros git pull
```

## 3. Crear y revisar el .env

```bash
pnpm install
pnpm init-env --domain crm.consultorio-lima.pe
```

Crea el `.env` con todos los secretos ya generados, incluida `BOT_API_KEY`, la
llave con la que el CRM y el agente se hablan (nunca pisa uno existente).
**Respáldalo en un lugar seguro**: si pierdes `ENCRYPTION_KEY`, el token de
WhatsApp guardado deja de poder leerse.

Edita el `.env` (`nano .env`) y agrega:

```bash
AGENDA=on                     # activa Citas, horarios y recordatorios
META_APP_SECRET=...           # App Secret de la app de Meta (obligatorio en producción)
ALLOWED_WA_IDS=51987654321    # MODO PRUEBA: el agente solo le contesta a este número (el tuyo)
```

- `META_APP_SECRET` sale de developers.facebook.com → tu app → Configuración →
  Básica. Sin él, el webhook rechaza todos los mensajes: es una protección del
  fork, no un error.
- `ALLOWED_WA_IDS` es el modo prueba. Mientras esté puesto, el agente solo le
  contesta a esos números; los demás mensajes llegan a la Bandeja y los atiende
  una persona. Se quita en el paso 6.

Valida antes de arrancar:

```bash
pnpm doctor
```

Debe terminar con `0 ✗`. Cada ✗ trae el comando que lo arregla.

## 4. Levantar todo

```bash
docker compose up -d --build
```

**Siempre con `--build`**: la imagen del fork no existe en ningún registro.
La primera vez tarda varios minutos. Caddy pide el certificado https solo, y
las tablas de la base se crean al arrancar.

```bash
curl -s https://crm.consultorio-lima.pe/api/health
# {"ok":true,"version":"2.18.0","features":{"agenda":true,...}}

docker compose ps        # app, nea, postgres, backup y caddy: todos «running»
```

Si algo no responde:

| Síntoma | Dónde mirar |
|---|---|
| `/api/health` no contesta | `docker compose logs app --tail 50` |
| No hay https | `docker compose logs caddy --tail 50` (casi siempre el DNS todavía no apunta al servidor) |
| El agente no aparece conectado | `docker compose logs nea --tail 50` |
| Se quedó sin memoria al construir | Servidor de 2 GB: agrega swap (`sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile`) y repite |

## 5. Lo que se hace dentro de la app

Entra a `https://crm.consultorio-lima.pe`. La **Guía de inicio** te lleva por
los pasos y marca cada uno cuando queda listo.

1. **Registro del dueño.** Quien se registra primero crea la organización y es
   el **propietario**; después el registro público se cierra. Que el **dueño del
   negocio** lo haga con su correo y su contraseña, delante de ti: no uses una
   cuenta tuya.
2. **Ajustes → IA.** Elige proveedor y modelo, pega la llave, **Probar
   conexión**, guarda. Con esa misma llave piensa el agente: no hay que ponerla
   en ningún otro lado.
3. **Ajustes → WhatsApp.** Pega el WABA ID, el Phone Number ID y el token
   permanente → **Probar conexión** → guardar. La app registra el webhook en
   Meta por ti. Cómo obtener esos datos: [`README-original.md`](../README-original.md)
   → «Modo directo».
   - Si la pantalla pide el ID de la **Cuenta de mensajes**, déjalo vacío: la
     app intenta encontrarla sola. Sin ella, en cuentas nuevas de Meta las
     plantillas de recordatorio no se pueden crear.
4. **Ajustes → Marca.** Nombre del negocio, moneda **PEN** y color. El nombre
   que pongas es el que ve el cliente, y con un nombre distinto de «Vocero» deja
   de dibujarse el logo de Vocero.
5. **Agente.** Nombre, tono, instrucciones, reglas de escalamiento y
   **conocimiento** (servicios, precios, horarios, ubicación, formas de pago,
   preguntas frecuentes). Esto es lo que más pesa en la calidad: ve de a poco y
   usa los datos reales del cliente. **No cargues el demo.**
   - El tono nace en «Español de Perú…»: ajústalo al negocio (de usted o de tú).
   - En la misma pantalla se eligen las **herramientas** del agente: agendar,
     reprogramar, mover de etapa. Apaga las que el negocio no quiera.
6. **Ajustes → Agenda.** Horarios de atención, duración de cada cita y zona
   `America/Lima`.
7. **Guía de inicio → «Conecta tu agente».** Debe marcarse solo, con la versión
   del agente. Si no, revisa `docker compose logs nea`.
8. **Laboratorio → Correr evaluación.** Clientes simulados le escriben al
   agente de verdad. Corrige el conocimiento donde marque **rojo** (suele ser
   algo que el agente no sabía) y vuelve a correrlo hasta que no queden rojos.
9. **Recordatorios de cita.**
   - **Ajustes → Plantillas:** crea la plantilla de recordatorio (categoría
     Utilidad, idioma `es_PE`, con `{{1}}` nombre, `{{2}}` día y hora, `{{3}}`
     negocio). **Meta tiene que aprobarla**: puede tardar de minutos a horas.
   - **Ajustes → Agenda → Recordatorios:** elige la plantilla aprobada y las
     horas (24 h y/o 2 h antes).
10. **Ajustes → Equipo.** El dueño crea las cuentas de su recepcionista o
    asistentes (correo y contraseña). Ellas atienden la Bandeja pero **no pueden
    cambiar la configuración**.
11. **Ajustes → Respuestas rápidas** (opcional). Textos que el equipo inserta
    escribiendo `/` en el chat: horario, formas de pago, ubicación.
12. **Guía de inicio → Encender.** Hasta aquí el agente no le contesta a nadie.

## 6. Prueba real y salida del modo prueba

Con el agente encendido y `ALLOWED_WA_IDS` todavía puesto:

- [ ] Escribe desde tu celular al número del negocio: el mensaje aparece en la
      Bandeja y el agente contesta.
- [ ] Manda una **nota de voz**: el agente la entiende y contesta por escrito.
- [ ] Pide una cita: aparece en **Citas**.
- [ ] Escribe «quiero hablar con una persona»: la IA se pausa en esa
      conversación y queda avisado en la Bandeja.
- [ ] Escribe desde otro número que no esté en la lista: llega a la Bandeja y
      el agente **no** contesta.

Cuando todo pase, quita el modo prueba: borra la línea `ALLOWED_WA_IDS` del
`.env` y recarga la configuración:

```bash
docker compose up -d
```

(Un reinicio no basta: las variables solo se leen al recrear el contenedor.)

## 7. Entrega

Con el cliente delante, comprueba:

- [ ] Un mensaje a su WhatsApp aparece en la Bandeja y el agente contesta.
- [ ] Una cita pedida por WhatsApp aparece en **Citas**.
- [ ] El Laboratorio no tiene rojos.
- [ ] Sus empleados entran con su propia cuenta.
- [ ] El dueño sabe pasar a atención humana (apagar la IA en una conversación).
- [ ] El dueño tiene la app en su celular: en el navegador del teléfono, menú →
      **Instalar app**. Queda con su icono y abre en la Bandeja.

Y déjale por escrito: la dirección, cómo contactarte y que **las contraseñas
las guarda él**.

## Después de entregar

**Respaldos.** El servicio `backup` guarda cada día un volcado en
`~/vocero/backups` (los últimos 14 días), pero en el **mismo servidor**: si el
servidor se pierde, se pierde todo. Copia la carpeta fuera, por ejemplo desde tu
PC:

```powershell
scp -r usuario@IP-DEL-SERVIDOR:~/vocero/backups C:\respaldos\cliente-lima
```

**Actualizar** (tus cambios del fork):

```bash
cd ~/vocero && git pull && docker compose up -d --build
```

Las migraciones corren solas al arrancar. Antes de actualizar un cliente real,
prueba el cambio en tu PC. La versión del agente se fija con `NEA_VERSION` en
el `.env`; sin ella, usa la que trae `docker-compose.yml`.

**Si el dueño olvida su contraseña.** La app no tiene «olvidé mi contraseña» ni
una pantalla para cambiarla (no usa correo). Se hace desde el servidor:

```bash
NEW_PASSWORD='la-contraseña-nueva' node scripts/reset-password.mjs correo@del-dueno.pe
```

El script no toca la base de datos: imprime una instrucción SQL. Pégala en la
base con:

```bash
docker compose exec postgres psql -U postgres -d vocero
```

**Ver qué pasa** (el agente no contesta, un mensaje no llega…):

```bash
docker compose logs app --tail 100 -f      # el CRM. Ctrl + C para salir
docker compose logs nea --tail 100 -f      # el agente
docker compose ps                          # estado de cada servicio
```

- El agente se pausa solo si el proveedor de IA rechaza la llave (401) o se
  queda sin saldo (402); un aviso lo dice en toda la app y en Ajustes → IA.
- Si un mensaje de Meta falló al procesarse, se reintenta solo. Los que agotan
  los intentos se ven en **Ajustes → WhatsApp**, con un botón **Reintentar**.
- La tarjeta **«Quién responde»** de la pantalla Agente dice si el agente está
  conectado, apagado o si no hay ninguno.

## Lo que todavía no está resuelto

Ver [`limites.md`](limites.md) para la lista completa. Lo que afecta a la
instalación:

- **Cambiar correo, nombre o contraseña desde la app:** no existe esa pantalla.
- **Conexión del número:** es manual (Modo directo). El botón «Conectar con
  Meta» existe desde la 2.7, pero exige una app de Meta propia con permisos
  avanzados aprobados; ver [`embedded-signup.md`](embedded-signup.md). No
  permite que el cliente siga usando el mismo número en la app del celular.
- **Páginas legales** (privacidad, términos, eliminación de datos): Meta las
  pide para una app propia en producción y no están construidas.
