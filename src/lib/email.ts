const RESEND_API_URL = "https://api.resend.com/emails";
const FROM_ADDRESS = "Velvetine <noreply@velvetine.app>"; // update once the domain is registered and verified in Resend

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    // Dev fallback: no Resend account connected yet. Prints the real
    // reset link to the server terminal so the whole flow can be tested
    // end-to-end before that account exists. Remove nothing here when
    // RESEND_API_KEY is added later - it starts sending real emails
    // automatically.
    console.log(`[e-post ej konfigurerad] Återställningslänk för ${to}:\n${resetUrl}`);
    return;
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to,
      subject: "Återställ ditt lösenord – Velvetine",
      html: `<p>Klicka på länken för att välja ett nytt lösenord:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>Länken slutar gälla om en timme. Bad du inte om detta kan du bortse från mejlet.</p>`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}

/**
 * Sends the "we updated our terms/privacy policy" notice. Called from an
 * explicit admin action, not automatically - the person who updates the
 * policy text is the one who decides when it's ready to announce.
 */
export async function sendPolicyUpdateEmail(
  to: string,
  message: string,
  termsUrl: string,
  privacyUrl: string
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[e-post ej konfigurerad] Villkorsavisering till ${to}:\n${message}`);
    return;
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to,
      subject: "Vi har uppdaterat våra villkor – Velvetine",
      html: `<p>${message}</p><p><a href="${termsUrl}">Villkor</a> · <a href="${privacyUrl}">Integritetspolicy</a></p>`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}

export async function sendVerificationEmail(to: string, verifyUrl: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[e-post ej konfigurerad] Verifieringslänk för ${to}:\n${verifyUrl}`);
    return;
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to,
      subject: "Bekräfta din e-postadress – Velvetine",
      html: `<p>Klicka på länken för att bekräfta din e-postadress:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>Länken slutar gälla om 24 timmar.</p>`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}

export async function sendNewMatchEmail(to: string, matchUrl: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[e-post ej konfigurerad] Ny matchning-mejl till ${to}: ${matchUrl}`);
    return;
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to,
      subject: "Ni matchade på Velvetine",
      html: `<p>Ni gillade varandra! Chatta med er nya matchning:</p><p><a href="${matchUrl}">${matchUrl}</a></p>`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}

/**
 * TILLAGT 2026-09-26 (Christoffer frågade om automatiska varningar finns -
 * svaret var att checkImageSafety() i imageModeration.ts redan upptäcker
 * misstänkt CSAM automatiskt och fryser kontot direkt, men ingen fick
 * någon avisering om det - det låg bara som en SafetyFlag-rad i
 * adminpanelen tills någon råkade titta där. Samma "AKUT"-mönster som
 * redan finns på Meetrana (se sendUrgentModerationAlert i
 * meetrana/src/lib/moderation/report.ts) - ett kritiskt fynd får aldrig
 * bara tyst vänta på att en människa loggar in och kollar av en slump.
 *
 * Får ALDRIG throwa - den anropas från den kritiska
 * granskningsvägen (checkImageSafety) och ett mejlfel där ska aldrig
 * kunna hindra att kontot faktiskt fryses.
 */
export async function sendUrgentSafetyAlert(params: {
  userId: string;
  context: string;
  imageUrl: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const toAddress = process.env.ADMIN_SAFETY_ALERT_EMAIL || "citallshop@gmail.com";

  if (!apiKey) {
    console.error(
      `[SÄKERHETSVARNING] RESEND_API_KEY saknas - kunde inte skicka AKUT-mejl för misstänkt CSAM (användare ${params.userId}, kontext ${params.context}). Kontot är ändå fryst.`
    );
    return;
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_ADDRESS,
        to: toAddress,
        subject: "\u{1F6A8}\u{1F6A8} AKUT: misstänkt CSAM upptäckt på Velvetine",
        html: `
          <p><strong>\u{1F6A8}\u{1F6A8} AKUT - kräver omedelbar mänsklig granskning</strong></p>
          <p>Velvetines automatiska bildgranskning har flaggat en bild från användare
          <code>${params.userId}</code> (kontext: ${params.context}) som misstänkt CSAM.</p>
          <p>Kontot är redan automatiskt fryst (SUSPENDED) och en SafetyFlag-rad har skapats.</p>
          <p>Gå till adminpanelen (Säkerhetsflaggor) för att granska ärendet och hantera
          anmälan till NCMEC/polis omedelbart.</p>
        `,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`[SÄKERHETSVARNING] Kunde inte skicka AKUT-mejl: ${res.status} ${text}`);
    }
  } catch (err) {
    console.error("[SÄKERHETSVARNING] Kunde inte skicka AKUT-mejl:", err);
  }
}

/**
 * Skickar ETT mejl som en del av ett massutskick till alla aktiva
 * medlemmar (se src/lib/broadcast.ts, /admin/broadcast) - fritt ämne och
 * meddelande, till skillnad från de fasta mallarna ovan. Samma
 * no-op-om-ingen-nyckel-mönster som resten av filen.
 */
export async function sendBroadcastEmail(
  to: string,
  subject: string,
  message: string,
  linkUrl?: string | null
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[e-post ej konfigurerad] Massutskick till ${to}: ${subject}`);
    return;
  }

  const linkHtml = linkUrl ? `<p><a href="${linkUrl}">${linkUrl}</a></p>` : "";

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to,
      subject: `${subject} – Velvetine`,
      html: `<p>${message.replace(/\n/g, "<br>")}</p>${linkHtml}`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}

/**
 * TILLAGD 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart
 * FÖRE lansering) - påminnelse inför ett bokat kurstillfälle
 * (CourseSession), skickad av cronjobbet i
 * api/cron/course-reminders/route.ts till kursledaren och alla ACTIVE
 * deltagare. Samma no-op-om-ingen-nyckel-mönster som resten av filen.
 */
export async function sendCourseReminderEmail(
  to: string,
  courseTitle: string,
  startAt: Date,
  courseUrl: string
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const whenText = startAt.toLocaleString("sv-SE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (!apiKey) {
    console.log(`[e-post ej konfigurerad] Kurspåminnelse till ${to}: "${courseTitle}" ${whenText}`);
    return;
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to,
      subject: `Påminnelse: ${courseTitle} snart igång – Velvetine`,
      html: `<p>Påminnelse om att <strong>${courseTitle}</strong> börjar ${whenText}.</p><p><a href="${courseUrl}">${courseUrl}</a></p>`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}

export async function sendNewMessageEmail(
  to: string,
  senderName: string,
  matchUrl: string
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[e-post ej konfigurerad] Nytt meddelande-mejl till ${to} från ${senderName}: ${matchUrl}`);
    return;
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to,
      subject: `${senderName} skickade dig ett meddelande – Velvetine`,
      html: `<p>Du har ett nytt meddelande på Velvetine:</p><p><a href="${matchUrl}">${matchUrl}</a></p>`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}
