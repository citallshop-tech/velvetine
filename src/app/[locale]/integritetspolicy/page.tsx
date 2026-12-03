import { LegalPage } from "@/components/LegalPage";
import { Link } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - den gamla
// policyn hade ett helt avsnitt (2b) om att kön/vem-man-söker är en
// särskild kategori personuppgift (kan avslöja sexuell läggning,
// GDPR artikel 9) med separat samtycke vid registrering. De fälten
// finns inte längre i schemat - Velvetine samlar inte längre in kön
// eller matchningspreferenser. Avsnittet och samtycket är därför
// borttaget i sin helhet, inte bara omskrivet.
export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const userId = await getSessionUserId();
  const homeHref = userId ? "/dashboard" : "/";

  if (locale === "en") {
    return (
      <LegalPage title="Privacy Policy" updated="December 3, 2026" homeHref={homeHref}>
        <p className="text-xs">
          The Swedish version of this policy is the legally authoritative
          one. This English version is provided for convenience.
        </p>
        <section>
          <h2>1. Data controller</h2>
          <p>
            C it all (org. no. 851001-4692) is the data controller for
            processing your personal data in Velvetine.
          </p>
        </section>

        <section>
          <h2>2. What data we collect</h2>
          <ul>
            <li>Account details: name, email, password (stored hashed, never in plain text), date of birth</li>
            <li>Profile content: photos, bio, occupation, city/country</li>
            <li>Course content: courses you create as a course leader (title, description, price information, payment instructions for participants), enrollment requests and their status</li>
            <li>Messages: group chat messages in a course, and private messages between participants in a course</li>
            <li>Payment details for your own course leader plan (handled by Stripe - we never store your full card details ourselves). Payments between a course leader and a participant for a course itself never pass through us or our systems at all - see section 3 of our Terms</li>
            <li>Reports you make or are the subject of</li>
            <li>Basic, non-identifying visit statistics (see section 6)</li>
          </ul>
        </section>

        <section>
          <h2>3. Why we process this data (legal basis)</h2>
          <ul>
            <li><strong>Contract</strong> - to provide the service you signed up for</li>
            <li><strong>Legitimate interest</strong> - for safety, reviewing reports, and preventing abuse</li>
            <li><strong>Legal obligation</strong> - e.g. bookkeeping of payments for your course leader plan</li>
          </ul>
        </section>

        <section>
          <h2>4. Who we share data with</h2>
          <ul>
            <li><strong>Stripe</strong> - processing payment for a course leader&apos;s own monthly plan. Stripe is never involved in, and never sees, the payment between a course leader and a participant for a course itself</li>
            <li><strong>Supabase</strong> - database hosting, servers within the EU (Ireland)</li>
            <li><strong>OpenAI</strong> - used for two things: assessing the severity of reports (only the report&apos;s text, never your profile, photos, or messages), and automatically screening uploaded photos for nudity and content involving minors before they&apos;re accepted. OpenAI offers a free standard Data Processing Addendum with the EU Standard Contractual Clauses required for transfers outside the EU/EEA already built in.</li>
            <li><strong>Jitsi Meet</strong> - video calls for a course run on Jitsi&apos;s meet.jit.si service. We only send a randomly generated, hard-to-guess room name and your display name to Jitsi - never your email or other account details.</li>
          </ul>
          <p>We never sell your data to third parties.</p>
        </section>

        <section>
          <h2>5. How long we keep data</h2>
          <p>
            As long as your account is active. If you close your own
            account, your personal data (name, email, bio) is overwritten
            immediately. Following a permanent ban after serious incidents,
            data may exceptionally be kept longer, as evidence should a
            criminal investigation become relevant.
          </p>
          <p>
            Course group chat and private messages are automatically
            deleted after 90 days - we don&apos;t keep conversations any
            longer than that, regardless of whether the account or course
            otherwise stays active.
          </p>
          <p>
            Payment-related bookkeeping records for your own course leader
            plan are kept for 7 years after the end of the calendar year
            they concern, per Swedish bookkeeping law - this applies
            regardless of whether the account itself is deleted earlier. We
            never keep bookkeeping records of payments between a course
            leader and a participant, because we&apos;re never a party to
            that payment in the first place.
          </p>
        </section>

        <section>
          <h2>6. Cookies and visit statistics</h2>
          <p>
            We count page visits to understand how the service is used.
            This uses a randomly generated cookie (velvetine_visitor_id) that
            is only set if you turn on &ldquo;Analytics&rdquo; in the cookie
            notice - off by default, and removed immediately if you turn it
            back off. See our{" "}
            <Link href="/cookies" className="text-gold hover:text-gold-bright">
              Cookie Policy
            </Link>{" "}
            for the full list of cookies we use.
          </p>
        </section>

        <section>
          <h2>7. Your rights</h2>
          <p>You have the right to:</p>
          <ul>
            <li>Access the data we hold about you</li>
            <li>Have inaccurate data corrected</li>
            <li>Request deletion of your data (you can also do this yourself in the app)</li>
            <li>Receive your data in a structured format (data portability) - including the courses you teach, your enrollments, and your own messages, exportable from your profile page</li>
            <li>Object to certain processing</li>
            <li>Complain to a data protection authority if you believe we&apos;re handling your data incorrectly - in Sweden, IMY (Integritetsskyddsmyndigheten); in other countries, your local equivalent</li>
          </ul>
        </section>

        <section>
          <h2>8. Members outside the EU/EEA</h2>
          <p>
            Velvetine is built to work across the countries our payment
            provider supports, not just Sweden. If you&apos;re a UK resident,
            you have the equivalent rights under UK GDPR. If you&apos;re a US
            resident in a state with its own privacy law (e.g. California&apos;s
            CCPA/CPRA), you have rights such as access, deletion, and
            opting out of the sale of personal data - we already don&apos;t sell
            data to anyone, so that opt-out is effectively the default for
            everyone. Where a local law gives you stronger protection than
            described here, that stronger protection applies.
          </p>
        </section>

        <section>
          <h2>9. Age limit</h2>
          <p>Velvetine is only for people aged 18 or older.</p>
        </section>

        <section>
          <h2>10. Contact</h2>
          <p>Questions about your data: support@velvetine.app</p>
        </section>
      </LegalPage>
    );
  }

  if (locale === "de") {
    return (
      <LegalPage title="Datenschutzerklärung" updated="3. Dezember 2026" homeHref={homeHref}>
        <p className="text-xs">
          Die schwedische Version dieser Richtlinie ist rechtlich
          maßgeblich. Diese deutsche Version dient nur der Übersicht.
        </p>
        <section>
          <h2>1. Verantwortlicher</h2>
          <p>
            C it all (Org.-Nr. 851001-4692) ist der Verantwortliche für die
            Verarbeitung deiner personenbezogenen Daten in Velvetine.
          </p>
        </section>

        <section>
          <h2>2. Welche Daten wir erheben</h2>
          <ul>
            <li>Kontodaten: Name, E-Mail, Passwort (gehasht gespeichert, niemals im Klartext), Geburtsdatum</li>
            <li>Profilinhalte: Fotos, Bio, Beruf, Stadt/Land</li>
            <li>Kursinhalte: Kurse, die du als Kursleiter erstellst (Titel, Beschreibung, Preisangaben, Zahlungsanweisungen für Teilnehmer), Anmeldungsanfragen und deren Status</li>
            <li>Nachrichten: Gruppenchat-Nachrichten in einem Kurs sowie private Nachrichten zwischen Teilnehmern eines Kurses</li>
            <li>Zahlungsdaten für deinen eigenen Kursleiter-Plan (abgewickelt über Stripe - wir speichern deine vollständigen Kartendaten niemals selbst). Zahlungen zwischen einem Kursleiter und einem Teilnehmer für den Kurs selbst laufen niemals über uns oder unsere Systeme - siehe Abschnitt 3 unserer Nutzungsbedingungen</li>
            <li>Meldungen, die du machst oder von denen du betroffen bist</li>
            <li>Grundlegende, nicht identifizierende Besuchsstatistiken (siehe Abschnitt 6)</li>
          </ul>
        </section>

        <section>
          <h2>3. Warum wir diese Daten verarbeiten (Rechtsgrundlage)</h2>
          <ul>
            <li><strong>Vertrag</strong> - um den Dienst bereitzustellen, für den du dich angemeldet hast</li>
            <li><strong>Berechtigtes Interesse</strong> - für Sicherheit, Prüfung von Meldungen und Missbrauchsprävention</li>
            <li><strong>Rechtliche Verpflichtung</strong> - z. B. Buchführung über Zahlungen für deinen Kursleiter-Plan</li>
          </ul>
        </section>

        <section>
          <h2>4. Mit wem wir Daten teilen</h2>
          <ul>
            <li><strong>Stripe</strong> - Zahlungsabwicklung für den eigenen monatlichen Plan eines Kursleiters. Stripe ist niemals an der Zahlung zwischen einem Kursleiter und einem Teilnehmer für den Kurs selbst beteiligt und sieht sie nie</li>
            <li><strong>Supabase</strong> - Datenbank-Hosting, Server innerhalb der EU (Irland)</li>
            <li><strong>OpenAI</strong> - für zwei Dinge genutzt: Einschätzung des Schweregrads von Meldungen (nur der Text der Meldung, niemals dein Profil, deine Fotos oder Nachrichten), und automatische Prüfung hochgeladener Fotos auf Nacktheit und Inhalte mit Minderjährigen, bevor sie akzeptiert werden. OpenAI bietet einen kostenlosen Standard-Auftragsverarbeitungsvertrag mit den für Übermittlungen außerhalb der EU/des EWR erforderlichen EU-Standardvertragsklauseln bereits integriert an.</li>
            <li><strong>Jitsi Meet</strong> - Videoanrufe für einen Kurs laufen über Jitsis meet.jit.si-Dienst. Wir senden nur einen zufällig generierten, schwer zu erratenden Raumnamen und deinen Anzeigenamen an Jitsi - niemals deine E-Mail oder andere Kontodaten.</li>
          </ul>
          <p>Wir verkaufen deine Daten niemals an Dritte.</p>
        </section>

        <section>
          <h2>5. Wie lange wir Daten aufbewahren</h2>
          <p>
            Solange dein Konto aktiv ist. Wenn du dein eigenes Konto
            schließt, werden deine personenbezogenen Daten (Name, E-Mail,
            Bio) sofort überschrieben. Nach einem dauerhaften Ausschluss
            wegen schwerwiegender Vorfälle können Daten ausnahmsweise
            länger aufbewahrt werden, als Beweismittel, falls eine
            strafrechtliche Untersuchung relevant wird.
          </p>
          <p>
            Gruppenchat- und private Nachrichten eines Kurses werden nach
            90 Tagen automatisch gelöscht - wir bewahren Unterhaltungen
            nicht länger auf, unabhängig davon, ob das Konto oder der Kurs
            ansonsten aktiv bleibt.
          </p>
          <p>
            Buchführungsunterlagen zu Zahlungen für deinen eigenen
            Kursleiter-Plan werden gemäß schwedischem Buchführungsrecht 7
            Jahre nach Ende des betreffenden Kalenderjahres aufbewahrt -
            dies gilt unabhängig davon, ob das Konto selbst früher gelöscht
            wird. Wir führen niemals Buchführungsunterlagen über Zahlungen
            zwischen einem Kursleiter und einem Teilnehmer, da wir an dieser
            Zahlung von vornherein nicht beteiligt sind.
          </p>
        </section>

        <section>
          <h2>6. Cookies und Besuchsstatistiken</h2>
          <p>
            Wir zählen Seitenaufrufe, um zu verstehen, wie der Dienst
            genutzt wird. Dabei wird ein zufällig generiertes Cookie
            (velvetine_visitor_id) verwendet, das nur gesetzt wird, wenn du
            &ldquo;Analyse&rdquo; im Cookie-Hinweis aktivierst - standardmäßig
            aus und sofort entfernt, wenn du es wieder ausschaltest. Siehe
            unsere{" "}
            <Link href="/cookies" className="text-gold hover:text-gold-bright">
              Cookie-Richtlinie
            </Link>{" "}
            für die vollständige Liste der von uns verwendeten Cookies.
          </p>
        </section>

        <section>
          <h2>7. Deine Rechte</h2>
          <p>Du hast das Recht:</p>
          <ul>
            <li>Auf die über dich gespeicherten Daten zuzugreifen</li>
            <li>Unrichtige Daten korrigieren zu lassen</li>
            <li>Die Löschung deiner Daten zu verlangen (das kannst du auch selbst in der App tun)</li>
            <li>Deine Daten in einem strukturierten Format zu erhalten (Datenportabilität) - einschließlich der Kurse, die du leitest, deiner Anmeldungen und deiner eigenen Nachrichten, exportierbar von deiner Profilseite</li>
            <li>Bestimmter Verarbeitung zu widersprechen</li>
            <li>Dich bei einer Datenschutzbehörde zu beschweren, wenn du glaubst, dass wir deine Daten falsch behandeln - in Schweden IMY (Integritetsskyddsmyndigheten); in anderen Ländern deine örtliche Entsprechung</li>
          </ul>
        </section>

        <section>
          <h2>8. Mitglieder außerhalb der EU/des EWR</h2>
          <p>
            Velvetine ist so konzipiert, dass es in allen Ländern
            funktioniert, die unser Zahlungsanbieter unterstützt, nicht nur
            in Schweden. Wenn du im Vereinigten Königreich ansässig bist,
            hast du gleichwertige Rechte nach der UK GDPR. Wenn du in den
            USA in einem Bundesstaat mit eigenem Datenschutzgesetz ansässig
            bist (z. B. Kaliforniens CCPA/CPRA), hast du Rechte wie Zugang,
            Löschung und Widerspruch gegen den Verkauf personenbezogener
            Daten - wir verkaufen ohnehin an niemanden Daten, sodass dieser
            Opt-out für alle effektiv der Standard ist. Wo ein lokales
            Gesetz dir stärkeren Schutz gewährt als hier beschrieben, gilt
            dieser stärkere Schutz.
          </p>
        </section>

        <section>
          <h2>9. Altersgrenze</h2>
          <p>Velvetine ist nur für Personen ab 18 Jahren.</p>
        </section>

        <section>
          <h2>10. Kontakt</h2>
          <p>Fragen zu deinen Daten: support@velvetine.app</p>
        </section>
      </LegalPage>
    );
  }

  if (locale === "es") {
    return (
      <LegalPage title="Política de Privacidad" updated="3 de diciembre de 2026" homeHref={homeHref}>
        <p className="text-xs">
          La versión en sueco de esta política es la legalmente vinculante.
          Esta versión en español se ofrece como referencia.
        </p>
        <section>
          <h2>1. Responsable del tratamiento</h2>
          <p>
            C it all (núm. de org. 851001-4692) es el responsable del
            tratamiento de tus datos personales en Velvetine.
          </p>
        </section>

        <section>
          <h2>2. Qué datos recopilamos</h2>
          <ul>
            <li>Datos de cuenta: nombre, correo electrónico, contraseña (almacenada cifrada, nunca en texto plano), fecha de nacimiento</li>
            <li>Contenido del perfil: fotos, biografía, ocupación, ciudad/país</li>
            <li>Contenido de cursos: cursos que creas como instructor (título, descripción, información de precio, instrucciones de pago para participantes), solicitudes de inscripción y su estado</li>
            <li>Mensajes: mensajes del chat grupal de un curso y mensajes privados entre participantes de un curso</li>
            <li>Datos de pago de tu propio plan de instructor (gestionados por Stripe - nunca almacenamos los datos completos de tu tarjeta nosotros mismos). Los pagos entre un instructor y un participante por el curso en sí nunca pasan por nosotros ni por nuestros sistemas - ver sección 3 de nuestros Términos</li>
            <li>Reportes que haces o de los que eres objeto</li>
            <li>Estadísticas de visitas básicas y no identificables (ver sección 6)</li>
          </ul>
        </section>

        <section>
          <h2>3. Por qué tratamos estos datos (base legal)</h2>
          <ul>
            <li><strong>Contrato</strong> - para prestar el servicio al que te suscribiste</li>
            <li><strong>Interés legítimo</strong> - para la seguridad, revisión de reportes y prevención de abusos</li>
            <li><strong>Obligación legal</strong> - p. ej., contabilidad de los pagos de tu plan de instructor</li>
          </ul>
        </section>

        <section>
          <h2>4. Con quién compartimos datos</h2>
          <ul>
            <li><strong>Stripe</strong> - procesamiento del pago del propio plan mensual de un instructor. Stripe nunca participa en el pago entre un instructor y un participante por el curso en sí, ni lo ve</li>
            <li><strong>Supabase</strong> - alojamiento de la base de datos, servidores dentro de la UE (Irlanda)</li>
            <li><strong>OpenAI</strong> - utilizado para dos cosas: evaluar la gravedad de los reportes (solo el texto del reporte, nunca tu perfil, fotos o mensajes), y analizar automáticamente las fotos subidas en busca de desnudez y contenido con menores antes de aceptarlas. OpenAI ofrece un acuerdo de tratamiento de datos estándar gratuito con las Cláusulas Contractuales Tipo de la UE necesarias para transferencias fuera de la UE/EEE ya incorporadas.</li>
            <li><strong>Jitsi Meet</strong> - las videollamadas de un curso funcionan sobre el servicio meet.jit.si de Jitsi. Solo enviamos a Jitsi un nombre de sala generado aleatoriamente y difícil de adivinar, y tu nombre visible - nunca tu correo electrónico ni otros datos de la cuenta.</li>
          </ul>
          <p>Nunca vendemos tus datos a terceros.</p>
        </section>

        <section>
          <h2>5. Cuánto tiempo conservamos los datos</h2>
          <p>
            Mientras tu cuenta esté activa. Si cierras tu propia cuenta,
            tus datos personales (nombre, correo, biografía) se sobrescriben
            de inmediato. Tras una expulsión permanente por incidentes
            graves, los datos pueden conservarse excepcionalmente más
            tiempo, como prueba en caso de que una investigación penal sea
            relevante.
          </p>
          <p>
            Los mensajes del chat grupal y los mensajes privados de un
            curso se eliminan automáticamente a los 90 días - no
            conservamos las conversaciones más tiempo que eso,
            independientemente de si la cuenta o el curso siguen activos.
          </p>
          <p>
            Los registros contables relacionados con los pagos de tu
            propio plan de instructor se conservan durante 7 años tras el
            final del año natural al que corresponden, según la ley de
            contabilidad sueca - esto aplica independientemente de si la
            cuenta misma se elimina antes. Nunca llevamos registros
            contables de los pagos entre un instructor y un participante,
            porque nunca somos parte de ese pago en primer lugar.
          </p>
        </section>

        <section>
          <h2>6. Cookies y estadísticas de visitas</h2>
          <p>
            Contamos las visitas a las páginas para entender cómo se usa el
            servicio. Esto utiliza una cookie generada aleatoriamente
            (velvetine_visitor_id) que solo se establece si activas
            &ldquo;Analítica&rdquo; en el aviso de cookies - desactivada por
            defecto, y eliminada de inmediato si la vuelves a desactivar.
            Consulta nuestra{" "}
            <Link href="/cookies" className="text-gold hover:text-gold-bright">
              Política de Cookies
            </Link>{" "}
            para ver la lista completa de cookies que usamos.
          </p>
        </section>

        <section>
          <h2>7. Tus derechos</h2>
          <p>Tienes derecho a:</p>
          <ul>
            <li>Acceder a los datos que tenemos sobre ti</li>
            <li>Corregir datos inexactos</li>
            <li>Solicitar la eliminación de tus datos (también puedes hacerlo tú mismo en la app)</li>
            <li>Recibir tus datos en un formato estructurado (portabilidad de datos) - incluyendo los cursos que impartes, tus inscripciones y tus propios mensajes, exportables desde tu página de perfil</li>
            <li>Oponerte a cierto tratamiento</li>
            <li>Presentar una reclamación ante una autoridad de protección de datos si crees que tratamos tus datos incorrectamente - en Suecia, IMY (Integritetsskyddsmyndigheten); en otros países, tu equivalente local</li>
          </ul>
        </section>

        <section>
          <h2>8. Miembros fuera de la UE/EEE</h2>
          <p>
            Velvetine está diseñado para funcionar en los países que admite
            nuestro proveedor de pagos, no solo en Suecia. Si resides en el
            Reino Unido, tienes derechos equivalentes según la UK GDPR. Si
            resides en EE. UU. en un estado con su propia ley de privacidad
            (p. ej., la CCPA/CPRA de California), tienes derechos como
            acceso, eliminación y exclusión de la venta de datos
            personales - ya no vendemos datos a nadie, por lo que esa
            exclusión es efectivamente la predeterminada para todos. Donde
            una ley local te otorgue una protección más fuerte que la
            descrita aquí, se aplica esa protección más fuerte.
          </p>
        </section>

        <section>
          <h2>9. Edad mínima</h2>
          <p>Velvetine es solo para personas de 18 años o más.</p>
        </section>

        <section>
          <h2>10. Contacto</h2>
          <p>Preguntas sobre tus datos: support@velvetine.app</p>
        </section>
      </LegalPage>
    );
  }

  return (
    <LegalPage title="Integritetspolicy" updated="3 december 2026" homeHref={homeHref}>
      <section>
        <h2>1. Personuppgiftsansvarig</h2>
        <p>
          C it all (org.nr 851001-4692) är personuppgiftsansvarig för
          behandlingen av dina personuppgifter i Velvetine.
        </p>
      </section>

      <section>
        <h2>2. Vilka uppgifter vi samlar in</h2>
        <ul>
          <li>Kontouppgifter: namn, e-post, lösenord (lagras hashat, aldrig i klartext), födelsedatum</li>
          <li>Profilinnehåll: foton, bio, yrke, stad/land</li>
          <li>Kursinnehåll: kurser du skapar som kursledare (titel, beskrivning, prisinformation, betalningsinstruktioner till deltagare), anmälningsförfrågningar och deras status</li>
          <li>Meddelanden: gruppchattmeddelanden i en kurs, samt privata meddelanden mellan deltagare i en kurs</li>
          <li>Betalningsuppgifter för din egen kursledarplan (hanteras av Stripe - vi lagrar aldrig dina fullständiga kortuppgifter själva). Betalningar mellan en kursledare och en deltagare för själva kursen går aldrig via oss eller våra system - se avsnitt 3 i våra villkor</li>
          <li>Rapporter du gör eller är föremål för</li>
          <li>Grundläggande, icke-identifierande besöksstatistik (se avsnitt 6)</li>
        </ul>
      </section>

      <section>
        <h2>3. Varför vi behandlar uppgifterna (rättslig grund)</h2>
        <ul>
          <li><strong>Avtal</strong> - för att leverera tjänsten du registrerade dig för</li>
          <li><strong>Berättigat intresse</strong> - för säkerhet, granskning av rapporter och att förhindra missbruk</li>
          <li><strong>Rättslig förpliktelse</strong> - t.ex. bokföring av betalningar för din kursledarplan</li>
        </ul>
      </section>

      <section>
        <h2>4. Vem vi delar uppgifter med</h2>
        <ul>
          <li><strong>Stripe</strong> - betalningshantering för en kursledares egen månadsplan. Stripe är aldrig inblandat i, och ser aldrig, betalningen mellan en kursledare och en deltagare för själva kursen</li>
          <li><strong>Supabase</strong> - databashotell, servrar inom EU (Irland)</li>
          <li><strong>OpenAI</strong> - används för två saker: bedöma allvarlighetsgraden i rapporter (bara rapportens text, aldrig din profil, dina foton eller meddelanden), och automatiskt granska uppladdade foton för nakenhet och innehåll med minderåriga innan de godkänns. OpenAI erbjuder ett kostnadsfritt standardbiträdesavtal med de EU-standardavtalsklausuler som krävs för överföringar utanför EU/EES redan inbyggda.</li>
          <li><strong>Jitsi Meet</strong> - videosamtal för en kurs körs via Jitsis tjänst meet.jit.si. Vi skickar bara ett slumpmässigt genererat, svårgissat rumsnamn och ditt visningsnamn till Jitsi - aldrig din e-post eller andra kontouppgifter.</li>
        </ul>
        <p>Vi säljer aldrig dina uppgifter till tredje part.</p>
      </section>

      <section>
        <h2>5. Hur länge vi sparar uppgifter</h2>
        <p>
          Så länge ditt konto är aktivt. Om du stänger ditt eget konto
          skrivs dina personuppgifter (namn, e-post, bio) över omedelbart.
          Efter en permanent avstängning vid allvarliga incidenter kan
          uppgifter undantagsvis sparas längre, som bevis om en
          brottsutredning blir aktuell.
        </p>
        <p>
          Gruppchatt- och privata meddelanden i en kurs raderas
          automatiskt efter 90 dagar - vi sparar aldrig konversationer
          längre än så, oavsett om kontot eller kursen i övrigt förblir
          aktiv.
        </p>
        <p>
          Bokföringsunderlag kopplat till betalningar för din egen
          kursledarplan sparas i 7 år efter utgången av det kalenderår de
          avser, enligt svensk bokföringslag - det gäller oavsett om
          kontot självt raderas tidigare. Vi sparar aldrig bokföringsunderlag
          för betalningar mellan en kursledare och en deltagare, eftersom
          vi aldrig är part i den betalningen över huvud taget.
        </p>
      </section>

      <section>
        <h2>6. Cookies och besöksstatistik</h2>
        <p>
          Vi räknar sidbesök för att förstå hur tjänsten används. Det
          använder en slumpmässigt genererad cookie (velvetine_visitor_id)
          som bara sätts om du slår på &ldquo;Analys&rdquo; i
          cookie-rutan - avstängd som standard, och tas bort omedelbart om
          du stänger av den igen. Se vår{" "}
          <Link href="/cookies" className="text-gold hover:text-gold-bright">
            Cookiepolicy
          </Link>{" "}
          för hela listan över cookies vi använder.
        </p>
      </section>

      <section>
        <h2>7. Dina rättigheter</h2>
        <p>Du har rätt att:</p>
        <ul>
          <li>Få tillgång till uppgifterna vi har om dig</li>
          <li>Få felaktiga uppgifter rättade</li>
          <li>Begära radering av dina uppgifter (det kan du också göra själv i appen)</li>
          <li>Få ut dina uppgifter i ett strukturerat format (dataportabilitet) - inklusive kurserna du håller, dina anmälningar och dina egna meddelanden, exporterbart från din profilsida</li>
          <li>Invända mot viss behandling</li>
          <li>Klaga till en tillsynsmyndighet om du tycker att vi hanterar dina uppgifter felaktigt - i Sverige IMY (Integritetsskyddsmyndigheten); i andra länder din lokala motsvarighet</li>
        </ul>
      </section>

      <section>
        <h2>8. Medlemmar utanför EU/EES</h2>
        <p>
          Velvetine är byggt för att fungera i alla länder vår
          betaltjänstleverantör stödjer, inte bara Sverige. Om du är
          bosatt i Storbritannien har du motsvarande rättigheter enligt UK
          GDPR. Om du är bosatt i USA i en delstat med egen
          integritetslag (t.ex. Kaliforniens CCPA/CPRA) har du rättigheter
          som tillgång, radering och att slippa att dina uppgifter säljs -
          vi säljer redan inte uppgifter till någon, så det undantaget är
          i praktiken standard för alla. Där lokal lag ger dig starkare
          skydd än det som beskrivs här gäller det starkare skyddet.
        </p>
      </section>

      <section>
        <h2>9. Åldersgräns</h2>
        <p>Velvetine är bara för personer som fyllt 18 år.</p>
      </section>

      <section>
        <h2>10. Kontakt</h2>
        <p>Frågor om dina uppgifter: support@velvetine.app</p>
      </section>
    </LegalPage>
  );
}
