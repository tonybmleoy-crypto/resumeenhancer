import path from "node:path";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Link,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { TailorResult } from "@/lib/tailor-result";

// The built-in PDF standard fonts (Helvetica etc.) only cover Latin glyphs —
// Cyrillic text renders as mojibake. PT Sans covers Cyrillic and ships under
// the SIL Open Font License (see src/fonts/OFL.txt), so it's safe to embed
// and redistribute.
let fontRegistered = false;
function ensureFont() {
  if (fontRegistered) return;
  const fontsDir = path.join(process.cwd(), "src", "fonts");
  Font.register({
    family: "Resume",
    fonts: [
      { src: path.join(fontsDir, "PT-Sans-Regular.ttf"), fontWeight: "normal" },
      { src: path.join(fontsDir, "PT-Sans-Bold.ttf"), fontWeight: "bold" },
    ],
  });
  // react-pdf's automatic hyphenation engine has known bugs that can drop
  // the first character of a word during line-break calculation (observed
  // with e.g. "AI Fundamentals" → "I Fundamentals"). A resume has no need
  // for mid-word hyphenation, so disable it outright.
  Font.registerHyphenationCallback((word) => [word]);
  fontRegistered = true;
}

const ACCENT = "#2456d1";

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 36,
    paddingHorizontal: 48,
    fontSize: 10.5,
    fontFamily: "Resume",
    color: "#111111",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  name: {
    fontSize: 21,
    fontFamily: "Resume",
    fontWeight: "bold",
    marginBottom: 2,
  },
  headline: {
    fontSize: 11.5,
    color: "#444444",
  },
  contactCol: {
    alignItems: "flex-end",
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  contactDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#999999",
    marginRight: 6,
  },
  contactText: {
    fontSize: 9.5,
    color: "#444444",
  },
  contactLink: {
    fontSize: 9.5,
    color: ACCENT,
    textDecoration: "none",
  },
  sectionTitle: {
    fontSize: 10.5,
    fontFamily: "Resume",
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#bbbbbb",
    borderBottomStyle: "dashed",
  },
  summaryText: {
    lineHeight: 1.5,
  },
  expBlock: {
    marginBottom: 10,
  },
  expHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  expTitle: {
    fontFamily: "Resume",
    fontWeight: "bold",
    fontSize: 10.5,
  },
  expPeriod: {
    fontSize: 9.5,
    color: "#555555",
  },
  expCompany: {
    fontSize: 10,
    color: "#333333",
    marginBottom: 3,
  },
  bulletText: {
    lineHeight: 1.4,
    marginBottom: 3,
    paddingLeft: 11,
    textIndent: -11,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  gridItem: {
    width: "50%",
    marginBottom: 4,
    paddingRight: 8,
  },
  gridItemText: {
    fontSize: 10,
  },
  eduBlock: {
    marginBottom: 6,
  },
  eduDegree: {
    fontFamily: "Resume",
    fontWeight: "bold",
    fontSize: 10.5,
  },
  eduMeta: {
    fontSize: 9.5,
    color: "#555555",
  },
  certBlock: {
    marginBottom: 4,
  },
  certName: {
    fontFamily: "Resume",
    fontWeight: "bold",
    fontSize: 10,
  },
  certIssuer: {
    fontSize: 9.5,
    color: "#555555",
  },
  pageNumber: {
    position: "absolute",
    bottom: 16,
    right: 48,
    fontSize: 8.5,
    color: "#999999",
  },
});

function toHref(kind: "mail" | "tel" | "url", value: string): string {
  if (kind === "mail") return `mailto:${value}`;
  if (kind === "tel") return `tel:${value.replace(/[^\d+]/g, "")}`;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function ContactLine({
  text,
  href,
}: {
  text: string;
  href?: string;
}) {
  return (
    <View style={styles.contactRow}>
      <View style={styles.contactDot} />
      {href ? (
        <Link src={href} style={styles.contactLink}>
          {text}
        </Link>
      ) : (
        <Text style={styles.contactText}>{text}</Text>
      )}
    </View>
  );
}

function ResumeDocument({ result }: { result: TailorResult }) {
  const { contact } = result;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.name}>{contact.name || "Резюме"}</Text>
            {contact.headline && (
              <Text style={styles.headline}>{contact.headline}</Text>
            )}
          </View>
          <View style={styles.contactCol}>
            {contact.phone && (
              <ContactLine text={contact.phone} href={toHref("tel", contact.phone)} />
            )}
            {contact.email && (
              <ContactLine text={contact.email} href={toHref("mail", contact.email)} />
            )}
            {contact.links.map((link, i) => (
              <ContactLine key={i} text={link} href={toHref("url", link)} />
            ))}
            {contact.location && <ContactLine text={contact.location} />}
          </View>
        </View>

        {result.summary && (
          <>
            <Text style={styles.sectionTitle}>О себе</Text>
            <Text style={styles.summaryText}>{result.summary}</Text>
          </>
        )}

        {result.experience.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Опыт работы</Text>
            {result.experience.map((exp, i) => (
              <View key={i} style={styles.expBlock}>
                <View style={styles.expHeaderRow} wrap={false}>
                  <Text style={styles.expTitle}>{exp.title}</Text>
                  <Text style={styles.expPeriod}>{exp.period}</Text>
                </View>
                <Text style={styles.expCompany} wrap={false}>
                  {exp.company}
                </Text>
                {exp.bullets.map((b, j) => (
                  <Text key={j} style={styles.bulletText}>
                    {"•  " + b}
                  </Text>
                ))}
              </View>
            ))}
          </>
        )}

        {result.skills.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Навыки</Text>
            <View style={styles.grid}>
              {result.skills.map((s, i) => (
                <View key={i} style={styles.gridItem}>
                  <Text style={styles.gridItemText}>{s}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {result.education.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Образование</Text>
            {result.education.map((edu, i) => (
              <View key={i} style={styles.eduBlock}>
                <Text style={styles.eduDegree}>{edu.degree}</Text>
                <Text style={styles.eduMeta}>
                  {[edu.institution, edu.period].filter(Boolean).join("  ·  ")}
                </Text>
              </View>
            ))}
          </>
        )}

        {result.certificates.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Сертификаты</Text>
            {result.certificates.map((cert, i) => (
              <View key={i} style={styles.certBlock} wrap={false}>
                <Text style={styles.certName}>{cert.name}</Text>
                {cert.issuer && <Text style={styles.certIssuer}>{cert.issuer}</Text>}
              </View>
            ))}
          </>
        )}

        {result.languages.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Языки</Text>
            <View style={styles.grid}>
              {result.languages.map((lang, i) => (
                <View key={i} style={styles.gridItem}>
                  <Text style={styles.gridItemText}>
                    {[lang.name, lang.level].filter(Boolean).join(" — ")}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  );
}

export async function renderResumePdf(result: TailorResult): Promise<Buffer> {
  ensureFont();
  return renderToBuffer(<ResumeDocument result={result} />);
}
