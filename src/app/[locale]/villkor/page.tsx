import { LegalPage } from "@/components/LegalPage";
import { getSessionUserId } from "@/lib/auth";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - Villkoren
// beskrev tidigare en dejtingtjänst (matchning efter kön, butik med
// profilramar, presentpoäng osv). Velvetine är nu en kursplattform:
// kursledare skapar kurser, deltagare ansöker om att gå med, och
// betalningen mellan dem sker helt utanför Velvetine. Det här är en av
// anledningarna till att Stripe pausade utbetalningar - villkoren
// måste spegla vad tjänsten faktiskt är innan vi svarar deras
// granskningsteam.
//
// UPPDATERAD 2026-12-04 - lade till ett stycke i avsnitt 3 (alla 4
// språk) om att kursledaren själv tillhandahåller och äger sitt eget
// videosamtalsverktyg (t.ex. eget Zoom-konto) och ansvarar för dess
// kostnad/tillgänglighet/kapacitet - Velvetine äger ingen
// videoinfrastruktur alls. Se avsnitt "Videosamtal bytt till extern
// länk" i velvetine-status.md för bakgrunden till beslutet.
export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const userId = await getSessionUserId();
  const homeHref = userId ? "/dashboard" : "/";

  if (locale === "en") {
    return (
      <LegalPage title="Terms" updated="December 4, 2026" homeHref={homeHref}>
        <p className="text-xs">
          The Swedish version of these terms is the legally authoritative
          one. This English version is provided for convenience.
        </p>
        <section>
          <h2>1. Who can use Velvetine</h2>
          <p>
            You must be at least 18 to create an account. The details you
            register (name, date of birth) must be accurate - providing a
            false age or identity breaches these terms and can lead to your
            account being suspended or deleted. You can use Velvetine to
            create and run courses as a course leader, to join courses as a
            participant, or both.
          </p>
        </section>

        <section>
          <h2>2. Course leader plans</h2>
          <p>
            To create and run courses, a course leader chooses one of
            several paid plans. Each plan sets how many active courses you
            can run at the same time and what else is included - this is
            listed in the app under &ldquo;Pricing and course leader
            tiers&rdquo;. Some plans require an application and approval in
            addition to payment - paying does not guarantee access to such
            a plan. Joining a course as a participant does not require a
            paid plan.
          </p>
          <p>
            A plan renews automatically each month until you cancel it. You
            can cancel or change plan at any time under &ldquo;My
            profile&rdquo; in the app - cancellation takes effect from the
            next billing period, and you keep your current plan for the
            period you&apos;ve already paid for.
          </p>
          <p>
            If you switch plans while already subscribed, your existing
            payment is changed rather than a second one being started -
            you&apos;re never charged for two plans at once; the difference
            is calculated automatically (charged or credited). Billing,
            invoices, and cancellation are handled through a secure page
            with our payment provider, Stripe, available from &ldquo;Manage
            membership&rdquo;. We never store your card details ourselves.
          </p>
          <p>
            Amounts already paid for a plan are not refunded, except where
            Swedish or other applicable consumer law requires it.
          </p>
        </section>

        <section>
          <h2>3. Courses and payment between members</h2>
          <p>
            A course leader sets their own price and payment method for
            their course (for example Swish, a payment link, or cash) and
            states this in the course listing. <strong>Velvetine is not a
            party to this payment.</strong> We never process, hold, or have
            access to money that changes hands between a course leader and
            a participant for a course itself - only the course leader&apos;s
            own monthly plan (section 2) is paid through us. Refunds,
            cancellations, and disputes about a course&apos;s price or content
            are between the course leader and the participant; Velvetine
            does not mediate or guarantee either side of that transaction.
          </p>
          <p>
            A course leader is solely responsible for the accuracy of their
            course listing, the quality and delivery of the course itself,
            and for complying with any law that applies to selling or
            teaching that course (such as consumer protection or
            tax rules). Velvetine only provides the listing, enrollment,
            chat, and video-call tools described in section 4.
          </p>
          <p>
            For video calls, a course leader supplies and links to their own
            video-call tool (for example their own Zoom, Teams, or Google
            Meet account) when creating or editing their course.{" "}
            <strong>Velvetine does not provide, host, or pay for any
            video-call infrastructure</strong> - we only store and display
            the link the course leader has entered. The course leader is
            responsible for that tool&apos;s availability, cost, and
            capacity (for example how many participants it allows), and for
            any data handled within it once a participant leaves Velvetine
            to join the call. Velvetine cannot see or control what happens
            inside a course leader&apos;s own video-call tool.
          </p>
        </section>

        <section>
          <h2>4. Joining, approval, and removal</h2>
          <p>
            A participant can request to join a published course. The
            course leader decides whether to approve or reject that
            request, and can set a maximum number of participants. Once
            approved, a participant gets access to the course&apos;s group
            chat, private messages with other participants, and video
            calls, for as long as they remain enrolled.
          </p>
          <p>
            A course leader can remove an already-approved participant from
            their course at any time, for example for violating section 5
            below. Removal ends that participant&apos;s access to the
            course&apos;s chat and video calls. Removal from a course does not
            by itself entitle either party to a refund of amounts already
            paid for the course between them - see section 3.
          </p>
        </section>

        <section>
          <h2>5. Conduct</h2>
          <p>In a course&apos;s chat, direct messages, or video calls, you may not:</p>
          <ul>
            <li>Harass, threaten, or demean another member</li>
            <li>Use a false identity</li>
            <li>Post or share illegal content</li>
            <li>Use the service to sell or advertise anything unrelated to the course</li>
            <li>Contact or target minors, or pose as a minor</li>
            <li>Record or share a video call without the other participants&apos; knowledge</li>
          </ul>
          <p>
            A course leader can remove a participant who breaks these rules
            from their course (section 4). We take active responsibility
            for safety on the platform through review, reporting, and the
            actions described in section 6.
          </p>
        </section>

        <section>
          <h2>6. Reporting and enforcement</h2>
          <p>
            Any member can report another account. Reports are reviewed by
            an administrator (with some AI assistance for severity
            assessment) and can result in:
          </p>
          <ul>
            <li><strong>Temporary suspension</strong> - the account can be reactivated</li>
            <li><strong>Permanent ban</strong> - the account is closed for good; data may be retained as evidence in serious cases</li>
            <li><strong>Deletion</strong> - you can delete your account at any time. Your profile (photos and bio) is then permanently removed. Data linked to reports or safety flags about you is excluded from this and is retained for as long as the law requires, or for as long as an investigation is ongoing, even after the account is deleted - this isn&apos;t treated as part of your profile, but as evidence of a possible rule violation</li>
          </ul>
          <p>
            An account that accumulates ten confirmed reports is
            automatically and permanently banned, regardless of what each
            individual report concerned. Fewer confirmed reports can lead
            to a temporary suspension at an administrator&apos;s discretion. In
            very serious cases, an account can be permanently banned
            immediately, without waiting for any threshold to be reached.
          </p>
        </section>

        <section>
          <h2>7. Intellectual property</h2>
          <p>
            You own the content you upload (photos, text, course
            descriptions). By posting it on Velvetine, you grant us the
            right to show it to other members of the service. The
            Velvetine brand and the platform&apos;s design and code belong to
            C it all.
          </p>
        </section>

        <section>
          <h2>8. Limitation of liability</h2>
          <p>
            Velvetine provides the platform that connects course leaders
            and participants - we are not a party to the courses
            themselves or to the payments made directly between members
            for them (section 3), and we do not guarantee the quality,
            safety, or outcome of any course or of how members behave
            toward each other. We are not liable for actions members take
            toward each other, but we commit to handling reports and acting
            under section 6.
          </p>
        </section>

        <section>
          <h2>9. Changes</h2>
          <p>
            We may update these terms. We&apos;ll notify you in the app or by
            email before material changes take effect, consistent with
            these terms.
          </p>
        </section>

        <section>
          <h2>10. Governing law</h2>
          <p>
            These terms are governed by Swedish law. If you&apos;re a consumer
            resident in another EU/EEA country, this doesn&apos;t take away the
            mandatory consumer-protection rights you have under the law of
            your own country of residence (EU Rome I Regulation, Art. 6(2)) -
            those continue to apply regardless of this clause. Nothing here
            limits rights you have under your local law that can&apos;t be
            waived by agreement.
          </p>
        </section>

        <section>
          <h2>11. Contact</h2>
          <p>Questions about these terms: support@velvetine.app</p>
        </section>
      </LegalPage>
    );
  }

  if (locale === "de") {
    return (
      <LegalPage title="Nutzungsbedingungen" updated="4. Dezember 2026" homeHref={homeHref}>
        <p className="text-xs">
          Die schwedische Version dieser Bedingungen ist rechtlich
          maßgeblich. Diese deutsche Version dient nur der Übersicht.
        </p>
        <section>
          <h2>1. Wer Velvetine nutzen darf</h2>
          <p>
            Du musst mindestens 18 Jahre alt sein, um ein Konto zu
            erstellen. Die Angaben, die du registrierst (Name,
            Geburtsdatum), müssen korrekt sein - ein falsches Alter oder
            eine falsche Identität verstößt gegen diese Bedingungen und
            kann zur Sperrung oder Löschung deines Kontos führen. Du kannst
            Velvetine nutzen, um als Kursleiter Kurse zu erstellen und zu
            leiten, als Teilnehmer Kursen beizutreten, oder beides.
          </p>
        </section>

        <section>
          <h2>2. Kursleiter-Pläne</h2>
          <p>
            Um Kurse zu erstellen und zu leiten, wählt ein Kursleiter einen
            von mehreren kostenpflichtigen Plänen. Jeder Plan legt fest,
            wie viele aktive Kurse du gleichzeitig leiten kannst und was
            sonst noch enthalten ist - dies ist in der App unter
            &ldquo;Preise und Kursleiter-Stufen&rdquo; aufgeführt. Manche
            Pläne erfordern zusätzlich zur Zahlung eine Bewerbung und
            Genehmigung - eine Zahlung garantiert keinen Zugang zu einem
            solchen Plan. Einem Kurs als Teilnehmer beizutreten erfordert
            keinen kostenpflichtigen Plan.
          </p>
          <p>
            Ein Plan verlängert sich automatisch jeden Monat, bis du ihn
            kündigst. Du kannst deinen Plan jederzeit unter &ldquo;Mein
            Profil&rdquo; in der App kündigen oder wechseln - die Kündigung
            wird zum nächsten Abrechnungszeitraum wirksam, und du behältst
            deinen aktuellen Plan für den bereits bezahlten Zeitraum.
          </p>
          <p>
            Wenn du den Plan wechselst, während du bereits abonniert bist,
            wird deine bestehende Zahlung geändert, anstatt eine zweite zu
            starten - du wirst nie für zwei Pläne gleichzeitig belastet;
            die Differenz wird automatisch berechnet (belastet oder
            gutgeschrieben). Abrechnung, Rechnungen und Kündigung werden
            über eine sichere Seite mit unserem Zahlungsanbieter Stripe
            abgewickelt, erreichbar über &ldquo;Mitgliedschaft
            verwalten&rdquo;. Wir speichern deine Kartendaten niemals
            selbst.
          </p>
          <p>
            Bereits gezahlte Beträge für einen Plan werden nicht erstattet,
            außer wenn schwedisches oder anderes geltendes
            Verbraucherrecht dies verlangt.
          </p>
        </section>

        <section>
          <h2>3. Kurse und Zahlungen zwischen Mitgliedern</h2>
          <p>
            Ein Kursleiter legt seinen eigenen Preis und seine eigene
            Zahlungsmethode für seinen Kurs fest (zum Beispiel Swish, einen
            Zahlungslink oder Bargeld) und gibt dies im Kursangebot an.{" "}
            <strong>Velvetine ist an dieser Zahlung nicht beteiligt.</strong>{" "}
            Wir verarbeiten, verwahren oder haben niemals Zugriff auf Geld,
            das zwischen einem Kursleiter und einem Teilnehmer für den Kurs
            selbst den Besitzer wechselt - nur der monatliche Plan des
            Kursleiters selbst (Abschnitt 2) wird über uns bezahlt.
            Rückerstattungen, Stornierungen und Streitigkeiten über Preis
            oder Inhalt eines Kurses sind Sache zwischen Kursleiter und
            Teilnehmer; Velvetine vermittelt nicht und garantiert keine der
            beiden Seiten dieser Transaktion.
          </p>
          <p>
            Ein Kursleiter ist allein verantwortlich für die Richtigkeit
            seines Kursangebots, die Qualität und Durchführung des Kurses
            selbst, und für die Einhaltung jeglichen Rechts, das auf den
            Verkauf oder die Vermittlung dieses Kurses anwendbar ist (etwa
            Verbraucherschutz- oder Steuerrecht). Velvetine stellt nur die
            in Abschnitt 4 beschriebenen Werkzeuge für Angebot, Anmeldung,
            Chat und Videoanrufe bereit.
          </p>
          <p>
            Für Videoanrufe stellt ein Kursleiter sein eigenes
            Videoanruf-Tool bereit und verlinkt es (zum Beispiel ein eigenes
            Zoom-, Teams- oder Google-Meet-Konto), wenn er seinen Kurs
            erstellt oder bearbeitet. <strong>Velvetine stellt keine
            Videoanruf-Infrastruktur bereit, hostet keine und bezahlt
            keine</strong> - wir speichern und zeigen nur den Link an, den
            der Kursleiter eingegeben hat. Der Kursleiter ist verantwortlich
            für die Verfügbarkeit, Kosten und Kapazität dieses Tools (zum
            Beispiel wie viele Teilnehmer es zulässt) und für alle Daten, die
            darin verarbeitet werden, sobald ein Teilnehmer Velvetine
            verlässt, um dem Anruf beizutreten. Velvetine kann nicht sehen
            oder kontrollieren, was innerhalb des eigenen Videoanruf-Tools
            eines Kursleiters geschieht.
          </p>
        </section>

        <section>
          <h2>4. Beitritt, Genehmigung und Entfernung</h2>
          <p>
            Ein Teilnehmer kann beantragen, einem veröffentlichten Kurs
            beizutreten. Der Kursleiter entscheidet, ob er diesen Antrag
            genehmigt oder ablehnt, und kann eine maximale Teilnehmerzahl
            festlegen. Nach der Genehmigung erhält ein Teilnehmer Zugang
            zum Gruppenchat des Kurses, zu privaten Nachrichten mit anderen
            Teilnehmern und zu Videoanrufen, solange er eingeschrieben
            bleibt.
          </p>
          <p>
            Ein Kursleiter kann einen bereits genehmigten Teilnehmer
            jederzeit aus seinem Kurs entfernen, zum Beispiel bei einem
            Verstoß gegen Abschnitt 5. Die Entfernung beendet den Zugang
            dieses Teilnehmers zu Chat und Videoanrufen des Kurses. Die
            Entfernung aus einem Kurs berechtigt keine der beiden Seiten
            automatisch zu einer Rückerstattung bereits gezahlter Beträge
            für den Kurs zwischen ihnen - siehe Abschnitt 3.
          </p>
        </section>

        <section>
          <h2>5. Verhalten</h2>
          <p>Im Chat, in privaten Nachrichten oder in Videoanrufen eines Kurses darfst du nicht:</p>
          <ul>
            <li>Ein anderes Mitglied belästigen, bedrohen oder herabwürdigen</li>
            <li>Eine falsche Identität verwenden</li>
            <li>Illegale Inhalte posten oder teilen</li>
            <li>Den Dienst nutzen, um etwas zu verkaufen oder zu bewerben, das nichts mit dem Kurs zu tun hat</li>
            <li>Minderjährige kontaktieren oder ansprechen, oder dich als Minderjähriger ausgeben</li>
            <li>Einen Videoanruf ohne das Wissen der anderen Teilnehmer aufzeichnen oder teilen</li>
          </ul>
          <p>
            Ein Kursleiter kann einen Teilnehmer, der gegen diese Regeln
            verstößt, aus seinem Kurs entfernen (Abschnitt 4). Wir
            übernehmen aktive Verantwortung für die Sicherheit auf der
            Plattform durch Überprüfung, Meldungen und die in Abschnitt 6
            beschriebenen Maßnahmen.
          </p>
        </section>

        <section>
          <h2>6. Meldungen und Maßnahmen</h2>
          <p>
            Jedes Mitglied kann ein anderes Konto melden. Meldungen werden
            von einem Administrator geprüft (mit etwas KI-Unterstützung zur
            Einschätzung des Schweregrads) und können zu Folgendem führen:
          </p>
          <ul>
            <li><strong>Vorübergehende Sperrung</strong> - das Konto kann reaktiviert werden</li>
            <li><strong>Dauerhafter Ausschluss</strong> - das Konto wird endgültig geschlossen; Daten können in schweren Fällen als Beweismittel aufbewahrt werden</li>
            <li><strong>Löschung</strong> - du kannst dein Konto jederzeit löschen. Dein Profil (Fotos und Bio) wird dann dauerhaft entfernt. Daten im Zusammenhang mit Meldungen oder Sicherheitsmarkierungen über dich sind davon ausgenommen und werden so lange aufbewahrt, wie es das Gesetz verlangt, oder solange eine Untersuchung läuft, auch nach Löschung des Kontos - dies wird nicht als Teil deines Profils behandelt, sondern als Beweis für einen möglichen Regelverstoß</li>
          </ul>
          <p>
            Ein Konto, das zehn bestätigte Meldungen ansammelt, wird
            automatisch und dauerhaft gesperrt, unabhängig davon, worum es
            bei jeder einzelnen Meldung ging. Weniger bestätigte Meldungen
            können nach Ermessen eines Administrators zu einer
            vorübergehenden Sperrung führen. In sehr schweren Fällen kann
            ein Konto sofort dauerhaft gesperrt werden, ohne auf das
            Erreichen eines Schwellenwerts zu warten.
          </p>
        </section>

        <section>
          <h2>7. Geistiges Eigentum</h2>
          <p>
            Du besitzt die Inhalte, die du hochlädst (Fotos, Texte,
            Kursbeschreibungen). Indem du sie auf Velvetine veröffentlichst,
            gewährst du uns das Recht, sie anderen Mitgliedern des Dienstes
            zu zeigen. Die Marke Velvetine sowie das Design und der Code
            der Plattform gehören C it all.
          </p>
        </section>

        <section>
          <h2>8. Haftungsbeschränkung</h2>
          <p>
            Velvetine stellt die Plattform bereit, die Kursleiter und
            Teilnehmer verbindet - wir sind weder Partei der Kurse selbst
            noch der Zahlungen, die direkt zwischen Mitgliedern dafür
            geleistet werden (Abschnitt 3), und wir garantieren weder die
            Qualität, Sicherheit noch das Ergebnis eines Kurses oder das
            Verhalten der Mitglieder zueinander. Wir haften nicht für
            Handlungen, die Mitglieder gegenüber anderen vornehmen,
            verpflichten uns aber, Meldungen zu bearbeiten und gemäß
            Abschnitt 6 zu handeln.
          </p>
        </section>

        <section>
          <h2>9. Änderungen</h2>
          <p>
            Wir können diese Bedingungen aktualisieren. Wir informieren
            dich in der App oder per E-Mail, bevor wesentliche Änderungen
            in Kraft treten, im Einklang mit diesen Bedingungen.
          </p>
        </section>

        <section>
          <h2>10. Anwendbares Recht</h2>
          <p>
            Diese Bedingungen unterliegen schwedischem Recht. Wenn du als
            Verbraucher in einem anderen EU-/EWR-Land ansässig bist, nimmt
            dies dir nicht die zwingenden Verbraucherschutzrechte, die dir
            nach dem Recht deines Wohnsitzlandes zustehen (EU-Rom-I-
            Verordnung, Art. 6 Abs. 2) - diese gelten unabhängig von dieser
            Klausel weiter. Nichts hierin beschränkt Rechte, die dir nach
            deinem lokalen Recht zustehen und die nicht durch Vereinbarung
            ausgeschlossen werden können.
          </p>
        </section>

        <section>
          <h2>11. Kontakt</h2>
          <p>Fragen zu diesen Bedingungen: support@velvetine.app</p>
        </section>
      </LegalPage>
    );
  }

  if (locale === "es") {
    return (
      <LegalPage title="Términos" updated="4 de diciembre de 2026" homeHref={homeHref}>
        <p className="text-xs">
          La versión en sueco de estos términos es la legalmente
          vinculante. Esta versión en español se ofrece como referencia.
        </p>
        <section>
          <h2>1. Quién puede usar Velvetine</h2>
          <p>
            Debes tener al menos 18 años para crear una cuenta. Los datos
            que registras (nombre, fecha de nacimiento) deben ser exactos -
            proporcionar una edad o identidad falsa incumple estos
            términos y puede provocar la suspensión o eliminación de tu
            cuenta. Puedes usar Velvetine para crear y dirigir cursos como
            instructor, para unirte a cursos como participante, o ambas
            cosas.
          </p>
        </section>

        <section>
          <h2>2. Planes de instructor</h2>
          <p>
            Para crear y dirigir cursos, un instructor elige uno de varios
            planes de pago. Cada plan establece cuántos cursos activos
            puedes dirigir a la vez y qué más incluye - esto se detalla en
            la app bajo &ldquo;Precios y niveles de instructor&rdquo;.
            Algunos planes requieren una solicitud y aprobación además del
            pago - pagar no garantiza el acceso a dicho plan. Unirse a un
            curso como participante no requiere un plan de pago.
          </p>
          <p>
            Un plan se renueva automáticamente cada mes hasta que lo
            canceles. Puedes cancelar o cambiar de plan en cualquier
            momento en &ldquo;Mi perfil&rdquo; en la app - la cancelación
            entra en vigor en el siguiente período de facturación, y
            conservas tu plan actual durante el período que ya has pagado.
          </p>
          <p>
            Si cambias de plan mientras ya estás suscrito, tu pago existente
            se modifica en lugar de iniciar uno segundo - nunca se te
            cobra por dos planes a la vez; la diferencia se calcula
            automáticamente (cargo o abono). La facturación, las facturas y
            la cancelación se gestionan a través de una página segura con
            nuestro proveedor de pagos, Stripe, disponible desde
            &ldquo;Gestionar membresía&rdquo;. Nunca almacenamos los datos
            de tu tarjeta nosotros mismos.
          </p>
          <p>
            Los importes ya pagados por un plan no se reembolsan, salvo
            cuando la ley de protección al consumidor sueca u otra
            aplicable lo exija.
          </p>
        </section>

        <section>
          <h2>3. Cursos y pagos entre miembros</h2>
          <p>
            Un instructor fija su propio precio y método de pago para su
            curso (por ejemplo Swish, un enlace de pago o efectivo) y lo
            indica en el anuncio del curso. <strong>Velvetine no es parte
            de este pago.</strong> Nunca procesamos, retenemos ni tenemos
            acceso al dinero que cambia de manos entre un instructor y un
            participante por el curso en sí - solo el plan mensual propio
            del instructor (sección 2) se paga a través de nosotros. Los
            reembolsos, cancelaciones y disputas sobre el precio o
            contenido de un curso son asunto entre el instructor y el
            participante; Velvetine no media ni garantiza ninguna de las
            partes de esa transacción.
          </p>
          <p>
            Un instructor es el único responsable de la exactitud de su
            anuncio de curso, de la calidad y entrega del curso en sí, y
            de cumplir cualquier ley aplicable a la venta o impartición de
            ese curso (como protección al consumidor o normativa fiscal).
            Velvetine solo proporciona las herramientas de anuncio,
            inscripción, chat y videollamadas descritas en la sección 4.
          </p>
          <p>
            Para las videollamadas, el instructor proporciona y enlaza su
            propia herramienta de videollamada (por ejemplo, su propia
            cuenta de Zoom, Teams o Google Meet) al crear o editar su curso.{" "}
            <strong>Velvetine no proporciona, aloja ni paga ninguna
            infraestructura de videollamadas</strong> - solo almacenamos y
            mostramos el enlace que el instructor ha introducido. El
            instructor es responsable de la disponibilidad, el coste y la
            capacidad de esa herramienta (por ejemplo, cuántos participantes
            permite), y de cualquier dato tratado dentro de ella una vez que
            un participante sale de Velvetine para unirse a la llamada.
            Velvetine no puede ver ni controlar lo que ocurre dentro de la
            herramienta de videollamada propia del instructor.
          </p>
        </section>

        <section>
          <h2>4. Unirse, aprobación y expulsión</h2>
          <p>
            Un participante puede solicitar unirse a un curso publicado. El
            instructor decide si aprueba o rechaza esa solicitud, y puede
            fijar un número máximo de participantes. Una vez aprobado, un
            participante obtiene acceso al chat grupal del curso, a
            mensajes privados con otros participantes y a videollamadas,
            mientras permanezca inscrito.
          </p>
          <p>
            Un instructor puede expulsar en cualquier momento a un
            participante ya aprobado de su curso, por ejemplo por infringir
            la sección 5. La expulsión pone fin al acceso de ese
            participante al chat y a las videollamadas del curso. La
            expulsión de un curso no da derecho por sí misma a ninguna de
            las partes a un reembolso de los importes ya pagados por el
            curso entre ellas - ver sección 3.
          </p>
        </section>

        <section>
          <h2>5. Conducta</h2>
          <p>En el chat, los mensajes privados o las videollamadas de un curso, no puedes:</p>
          <ul>
            <li>Acosar, amenazar o humillar a otro miembro</li>
            <li>Usar una identidad falsa</li>
            <li>Publicar o compartir contenido ilegal</li>
            <li>Usar el servicio para vender o promocionar algo no relacionado con el curso</li>
            <li>Contactar o dirigirte a menores, o hacerte pasar por menor</li>
            <li>Grabar o compartir una videollamada sin el conocimiento de los demás participantes</li>
          </ul>
          <p>
            Un instructor puede expulsar de su curso a un participante que
            incumpla estas reglas (sección 4). Asumimos una responsabilidad
            activa por la seguridad en la plataforma mediante revisión,
            reportes y las medidas descritas en la sección 6.
          </p>
        </section>

        <section>
          <h2>6. Reportes y medidas</h2>
          <p>
            Cualquier miembro puede reportar otra cuenta. Los reportes son
            revisados por un administrador (con cierta ayuda de IA para
            evaluar la gravedad) y pueden derivar en:
          </p>
          <ul>
            <li><strong>Suspensión temporal</strong> - la cuenta puede reactivarse</li>
            <li><strong>Expulsión permanente</strong> - la cuenta se cierra definitivamente; los datos pueden conservarse como prueba en casos graves</li>
            <li><strong>Eliminación</strong> - puedes eliminar tu cuenta en cualquier momento. Tu perfil (fotos y biografía) se elimina entonces de forma permanente. Los datos vinculados a reportes o señales de seguridad sobre ti quedan excluidos de esto y se conservan durante el tiempo que exija la ley, o mientras dure una investigación, incluso después de eliminar la cuenta - esto no se trata como parte de tu perfil, sino como prueba de una posible infracción de las normas</li>
          </ul>
          <p>
            Una cuenta que acumula diez reportes confirmados queda
            automática y permanentemente expulsada, independientemente de
            lo que trataba cada reporte individual. Menos reportes
            confirmados pueden derivar en una suspensión temporal a
            criterio de un administrador. En casos muy graves, una cuenta
            puede ser expulsada permanentemente de inmediato, sin esperar a
            que se alcance ningún umbral.
          </p>
        </section>

        <section>
          <h2>7. Propiedad intelectual</h2>
          <p>
            Tú eres propietario del contenido que subes (fotos, texto,
            descripciones de cursos). Al publicarlo en Velvetine, nos
            concedes el derecho de mostrarlo a otros miembros del servicio.
            La marca Velvetine y el diseño y código de la plataforma
            pertenecen a C it all.
          </p>
        </section>

        <section>
          <h2>8. Limitación de responsabilidad</h2>
          <p>
            Velvetine proporciona la plataforma que conecta a instructores
            y participantes - no somos parte de los cursos en sí ni de los
            pagos realizados directamente entre miembros por ellos (sección
            3), y no garantizamos la calidad, seguridad o resultado de
            ningún curso ni el comportamiento de los miembros entre sí. No
            somos responsables de las acciones que los miembros realicen
            entre sí, pero nos comprometemos a gestionar los reportes y
            actuar conforme a la sección 6.
          </p>
        </section>

        <section>
          <h2>9. Cambios</h2>
          <p>
            Podemos actualizar estos términos. Te avisaremos en la app o
            por correo electrónico antes de que entren en vigor cambios
            sustanciales, de acuerdo con estos términos.
          </p>
        </section>

        <section>
          <h2>10. Ley aplicable</h2>
          <p>
            Estos términos se rigen por la ley sueca. Si eres un
            consumidor residente en otro país de la UE/EEE, esto no te
            priva de los derechos imperativos de protección al consumidor
            que te corresponden según la ley de tu país de residencia
            (Reglamento Roma I de la UE, art. 6(2)) - esos derechos siguen
            aplicándose independientemente de esta cláusula. Nada de lo
            aquí dispuesto limita los derechos que tengas conforme a tu ley
            local que no puedan renunciarse mediante acuerdo.
          </p>
        </section>

        <section>
          <h2>11. Contacto</h2>
          <p>Preguntas sobre estos términos: support@velvetine.app</p>
        </section>
      </LegalPage>
    );
  }

  return (
    <LegalPage title="Villkor" updated="4 december 2026" homeHref={homeHref}>
      <section>
        <h2>1. Vem får använda Velvetine</h2>
        <p>
          Du måste vara minst 18 år för att skapa ett konto. Uppgifterna du
          registrerar (namn, födelsedatum) måste stämma - att ange fel
          ålder eller identitet bryter mot de här villkoren och kan leda
          till att ditt konto stängs av eller raderas. Du kan använda
          Velvetine för att skapa och driva kurser som kursledare, för att
          gå med i kurser som deltagare, eller båda delarna.
        </p>
      </section>

      <section>
        <h2>2. Kursledarplaner</h2>
        <p>
          För att skapa och driva kurser väljer en kursledare en av flera
          betalplaner. Varje plan avgör hur många aktiva kurser du kan
          driva samtidigt och vad som i övrigt ingår - det listas i appen
          under &ldquo;Priser och kursledarnivåer&rdquo;. Vissa planer
          kräver en ansökan och ett godkännande utöver betalning - att
          betala garanterar inte tillgång till en sådan plan. Att gå med i
          en kurs som deltagare kräver ingen betalplan.
        </p>
        <p>
          En plan förnyas automatiskt varje månad tills du säger upp den.
          Du kan säga upp eller byta plan när som helst under &ldquo;Min
          profil&rdquo; i appen - uppsägningen gäller från nästa
          betalperiod, och du behåller din nuvarande plan för perioden du
          redan betalat för.
        </p>
        <p>
          Om du byter plan medan du redan är aktiv ändras din befintliga
          betalning istället för att en andra startas - du debiteras
          aldrig för två planer samtidigt; mellanskillnaden beräknas
          automatiskt (debiteras eller krediteras). Fakturering, kvitton
          och uppsägning sköts via en säker sida hos vår betaltjänstleverantör
          Stripe, som nås via &ldquo;Hantera medlemskap&rdquo;. Vi lagrar
          aldrig dina kortuppgifter själva.
        </p>
        <p>
          Belopp som redan betalats för en plan återbetalas inte, förutom
          där svensk eller annan tillämplig konsumenträtt kräver det.
        </p>
      </section>

      <section>
        <h2>3. Kurser och betalning mellan medlemmar</h2>
        <p>
          En kursledare sätter sitt eget pris och sitt eget betalsätt för
          sin kurs (till exempel Swish, en betallänk eller kontant) och
          anger detta i kursens annons. <strong>Velvetine är inte part i
          den här betalningen.</strong> Vi hanterar, förvarar eller har
          aldrig tillgång till pengar som byter ägare mellan en kursledare
          och en deltagare för själva kursen - bara kursledarens egen
          månadsplan (avsnitt 2) betalas via oss. Återbetalningar,
          avbokningar och tvister om en kurs pris eller innehåll är en sak
          mellan kursledaren och deltagaren; Velvetine medlar inte och
          garanterar ingendera sidan i den transaktionen.
        </p>
        <p>
          En kursledare ansvarar ensam för att kursens annons stämmer, för
          kvaliteten och genomförandet av själva kursen, och för att följa
          lagar som gäller för att sälja eller hålla en sådan kurs (till
          exempel konsumentskydd eller skatteregler). Velvetine
          tillhandahåller bara verktygen för annonsering, anmälan, chatt
          och videosamtal som beskrivs i avsnitt 4.
        </p>
        <p>
          För videosamtal tillhandahåller och länkar kursledaren sitt eget
          videosamtalsverktyg (till exempel ett eget Zoom-, Teams- eller
          Google Meet-konto) när kursen skapas eller redigeras.{" "}
          <strong>Velvetine tillhandahåller, driftar eller betalar inte för
          någon videosamtalsinfrastruktur</strong> - vi lagrar och visar
          bara länken som kursledaren själv har angett. Kursledaren ansvarar
          för det verktygets tillgänglighet, kostnad och kapacitet (till
          exempel hur många deltagare det tillåter), samt för eventuella
          uppgifter som hanteras i det när en deltagare lämnar Velvetine för
          att gå med i samtalet. Velvetine kan varken se eller kontrollera
          vad som sker i kursledarens eget videosamtalsverktyg.
        </p>
      </section>

      <section>
        <h2>4. Att gå med, godkännas och tas bort</h2>
        <p>
          En deltagare kan skicka en förfrågan om att gå med i en
          publicerad kurs. Kursledaren avgör om förfrågan godkänns eller
          nekas, och kan sätta ett maxantal deltagare. När en deltagare är
          godkänd får hen tillgång till kursens gruppchatt, privata
          meddelanden med andra deltagare och videosamtal, så länge
          deltagandet varar.
        </p>
        <p>
          En kursledare kan när som helst ta bort en redan godkänd
          deltagare från sin kurs, till exempel vid brott mot avsnitt 5.
          Borttagning avslutar den deltagarens tillgång till kursens chatt
          och videosamtal. Borttagning från en kurs ger inte i sig någon av
          parterna rätt till återbetalning av belopp som redan betalats för
          kursen mellan dem - se avsnitt 3.
        </p>
      </section>

      <section>
        <h2>5. Uppförande</h2>
        <p>I en kurs gruppchatt, privata meddelanden eller videosamtal får du inte:</p>
        <ul>
          <li>Trakassera, hota eller förnedra en annan medlem</li>
          <li>Använda en falsk identitet</li>
          <li>Posta eller dela olagligt innehåll</li>
          <li>Använda tjänsten för att sälja eller marknadsföra något som inte hör till kursen</li>
          <li>Kontakta eller rikta dig mot minderåriga, eller utge dig för att vara minderårig</li>
          <li>Spela in eller dela ett videosamtal utan att övriga deltagare vet om det</li>
        </ul>
        <p>
          En kursledare kan ta bort en deltagare som bryter mot de här
          reglerna från sin kurs (avsnitt 4). Vi tar aktivt ansvar för
          säkerheten på plattformen genom granskning, rapportering och
          åtgärderna som beskrivs i avsnitt 6.
        </p>
      </section>

      <section>
        <h2>6. Rapportering och åtgärder</h2>
        <p>
          Vilken medlem som helst kan rapportera ett annat konto. Rapporter
          granskas av en administratör (med viss AI-hjälp för att bedöma
          allvarlighetsgrad) och kan leda till:
        </p>
        <ul>
          <li><strong>Tillfällig avstängning</strong> - kontot kan återaktiveras</li>
          <li><strong>Permanent avstängning</strong> - kontot stängs för gott; data kan sparas som bevis i allvarliga fall</li>
          <li><strong>Radering</strong> - du kan radera ditt konto när som helst. Din profil (foton och bio) tas då bort permanent. Data kopplad till rapporter eller säkerhetsflaggor om dig undantas från detta och sparas så länge lagen kräver, eller så länge en utredning pågår, även efter att kontot raderats - det här behandlas inte som en del av din profil, utan som bevis för en möjlig regelöverträdelse</li>
        </ul>
        <p>
          Ett konto som samlar på sig tio bekräftade rapporter stängs
          automatiskt och permanent av, oavsett vad varje enskild rapport
          handlade om. Färre bekräftade rapporter kan leda till en
          tillfällig avstängning efter en administratörs bedömning. I
          mycket allvarliga fall kan ett konto stängas av permanent direkt,
          utan att vänta på att något tröskelvärde nås.
        </p>
      </section>

      <section>
        <h2>7. Immateriella rättigheter</h2>
        <p>
          Du äger innehållet du laddar upp (foton, text, kursbeskrivningar).
          Genom att posta det på Velvetine ger du oss rätten att visa det
          för andra medlemmar av tjänsten. Varumärket Velvetine samt
          plattformens design och kod tillhör C it all.
        </p>
      </section>

      <section>
        <h2>8. Ansvarsbegränsning</h2>
        <p>
          Velvetine tillhandahåller plattformen som kopplar samman
          kursledare och deltagare - vi är inte part i själva kurserna
          eller i betalningarna som görs direkt mellan medlemmar för dem
          (avsnitt 3), och vi garanterar varken kvaliteten, säkerheten
          eller resultatet av en kurs eller hur medlemmar beter sig mot
          varandra. Vi ansvarar inte för handlingar medlemmar utför mot
          varandra, men åtar oss att hantera rapporter och agera enligt
          avsnitt 6.
        </p>
      </section>

      <section>
        <h2>9. Ändringar</h2>
        <p>
          Vi kan uppdatera de här villkoren. Vi meddelar dig i appen eller
          via e-post innan väsentliga ändringar träder i kraft, i enlighet
          med de här villkoren.
        </p>
      </section>

      <section>
        <h2>10. Tillämplig lag</h2>
        <p>
          De här villkoren regleras av svensk lag. Om du är konsument och
          bosatt i ett annat EU/EES-land tar det inte bort de tvingande
          konsumentskyddsregler du har enligt lagen i ditt eget hemland
          (EU:s Rom I-förordning, artikel 6.2) - de fortsätter att gälla
          oavsett den här klausulen. Inget här begränsar rättigheter du har
          enligt din lokala lag som inte kan avtalas bort.
        </p>
      </section>

      <section>
        <h2>11. Kontakt</h2>
        <p>Frågor om de här villkoren: support@velvetine.app</p>
      </section>
    </LegalPage>
  );
}
