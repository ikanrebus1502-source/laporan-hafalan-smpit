import React from "react";
import {
  Circle,
  Document,
  G,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";

export interface CertificatePdfProps {
  schoolName: string;
  schoolAddress: string;
  logoUrl: string | null;
  leaderName: string;
  signatureUrl: string | null;
  coordinatorName: string;
  coordinatorSignatureUrl: string | null;
  certificateNumber: string;
  title: string;
  studentName: string;
  studentNis: string;
  groupName: string;
  achievementType: string;
  predicateOrScore: string;
  issuedDateFormatted: string;
}

const NAVY = "#1D267D";
const NAVY_DARK = "#151C5E";
const CREAM = "#FDFBF7";
const GOLD = "#D97706";

const styles = StyleSheet.create({
  page: {
    backgroundColor: NAVY,
    flexDirection: "row",
    padding: 0,
    fontFamily: "Helvetica",
  },
  // Strip vertikal ornamen batik/bunga di sisi kiri (sesuai referensi)
  leftOuterMargin: {
    width: 24,
    backgroundColor: NAVY,
  },
  ornamentStrip: {
    width: 92,
    backgroundColor: CREAM,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  // Area kanan berisi kartu sertifikat melengkung (rounded)
  rightWrapper: {
    flex: 1,
    paddingTop: 24,
    paddingBottom: 24,
    paddingLeft: 26,
    paddingRight: 26,
  },
  innerCard: {
    flex: 1,
    backgroundColor: CREAM,
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 32,
    justifyContent: "space-between",
    position: "relative",
    overflow: "hidden",
  },
  watermarkWrap: {
    position: "absolute",
    top: 135,
    left: 0,
    right: 0,
    alignItems: "center",
    opacity: 0.06,
  },
  watermarkImg: {
    width: 230,
    height: 230,
    objectFit: "contain",
  },
  // Kop Sertifikat (Logo kiri + Teks tengah + Simetri kanan)
  letterhead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottomWidth: 2.5,
    borderBottomColor: NAVY,
  },
  logoBox: {
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: {
    width: 54,
    height: 54,
    objectFit: "contain",
  },
  letterheadCenter: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 10,
  },
  orgSubTitle: {
    fontSize: 10,
    fontFamily: "Times-Bold",
    color: NAVY,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  schoolTitle: {
    fontSize: 15,
    fontFamily: "Times-Bold",
    color: NAVY_DARK,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 2,
    textAlign: "center",
  },
  schoolAddress: {
    fontSize: 8.5,
    color: "#475569",
    marginTop: 3,
    textAlign: "center",
  },
  // Bagian Judul & Nomor
  titleBlock: {
    alignItems: "center",
    marginTop: 10,
  },
  mainTitle: {
    fontSize: 27,
    fontFamily: "Helvetica-Bold",
    color: NAVY,
    letterSpacing: 2.5,
    textTransform: "uppercase",
    textAlign: "center",
  },
  certNumber: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
    letterSpacing: 0.6,
    marginTop: 3,
  },
  // Bagian Isi Utama (Nama + Pita Capaian solid Navy seperti kotak "JURI")
  bodyBlock: {
    alignItems: "center",
    marginVertical: 6,
  },
  givenLabel: {
    fontSize: 11,
    color: "#334155",
    marginBottom: 6,
  },
  studentName: {
    fontSize: 30,
    fontFamily: "Times-BoldItalic",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 4,
  },
  studentMeta: {
    fontSize: 10,
    color: "#475569",
    marginBottom: 10,
  },
  asLabel: {
    fontSize: 10.5,
    color: "#334155",
    marginBottom: 8,
  },
  achievementRibbon: {
    backgroundColor: NAVY,
    paddingVertical: 8,
    paddingHorizontal: 26,
    borderRadius: 4,
    marginBottom: 10,
  },
  achievementRibbonText: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
    letterSpacing: 2.2,
    textTransform: "uppercase",
    textAlign: "center",
  },
  descriptionText: {
    fontSize: 10.5,
    color: "#334155",
    textAlign: "center",
    lineHeight: 1.45,
    maxWidth: "88%",
  },
  predicateBold: {
    fontFamily: "Helvetica-Bold",
    color: GOLD,
  },
  // Footer 2 Kolom Tanda Tangan (Simetris & Rapi)
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  sigCol: {
    width: 210,
    alignItems: "center",
  },
  sigDate: {
    fontSize: 9.5,
    color: "#334155",
    marginBottom: 2,
  },
  sigRole: {
    fontSize: 9.5,
    color: "#334155",
    marginBottom: 4,
    textAlign: "center",
  },
  sigImage: {
    width: 105,
    height: 44,
    objectFit: "contain",
    marginVertical: 2,
  },
  sigSpacer: {
    height: 46,
  },
  sigName: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0F172A",
    borderTopWidth: 1,
    borderTopColor: "#94A3B8",
    paddingTop: 4,
    paddingHorizontal: 10,
    textAlign: "center",
  },
  sigSub: {
    fontSize: 8.5,
    color: "#64748B",
    marginTop: 2,
    textAlign: "center",
  },
});

function OrnamentalStripSvg() {
  const medallions = [38, 108, 178, 248, 318, 388, 458, 528];
  return (
    <Svg width={92} height={595} viewBox="0 0 92 595">
      {medallions.map((cy, idx) => (
        <G key={idx}>
          {/* Medallion bunga besar kanan */}
          <Circle cx={56} cy={cy} r={24} fill={NAVY} />
          <Circle cx={56} cy={cy} r={19} fill="none" stroke={CREAM} strokeWidth={1.2} />
          {/* 4 kelopak bunga putih di tengah medallion */}
          <Path
            d={`M56 ${cy - 10} C59 ${cy - 5} 59 ${cy - 2} 56 ${cy} C53 ${cy - 2} 53 ${cy - 5} 56 ${cy - 10} Z`}
            fill={CREAM}
          />
          <Path
            d={`M56 ${cy + 10} C59 ${cy + 5} 59 ${cy + 2} 56 ${cy} C53 ${cy + 2} 53 ${cy + 5} 56 ${cy + 10} Z`}
            fill={CREAM}
          />
          <Path
            d={`M46 ${cy} C51 ${cy - 3} 54 ${cy - 3} 56 ${cy} C54 ${cy + 3} 51 ${cy + 3} 46 ${cy} Z`}
            fill={CREAM}
          />
          <Path
            d={`M66 ${cy} C61 ${cy - 3} 58 ${cy - 3} 56 ${cy} C58 ${cy + 3} 61 ${cy + 3} 66 ${cy} Z`}
            fill={CREAM}
          />
          <Circle cx={56} cy={cy} r={2.5} fill={GOLD} />

          {/* Ornamen bunga kecil kiri */}
          <G>
            <Circle cx={20} cy={cy + 35} r={3.5} fill={NAVY} />
            <Circle cx={20} cy={cy + 27} r={2.4} fill={NAVY} />
            <Circle cx={20} cy={cy + 43} r={2.4} fill={NAVY} />
            <Circle cx={12} cy={cy + 35} r={2.4} fill={NAVY} />
            <Circle cx={28} cy={cy + 35} r={2.4} fill={NAVY} />
            <Circle cx={20} cy={cy + 35} r={1.6} fill={CREAM} />
          </G>
        </G>
      ))}
    </Svg>
  );
}

export function CertificatePdfDocument(props: CertificatePdfProps) {
  return (
    <Document title={`${props.title} - ${props.studentName}`}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Margin kiri Royal Navy */}
        <View style={styles.leftOuterMargin} />

        {/* Strip vertikal ornamen bunga putih-navy ala referensi */}
        <View style={styles.ornamentStrip}>
          <OrnamentalStripSvg />
        </View>

        {/* Kartu utama cream melengkung di sisi kanan */}
        <View style={styles.rightWrapper}>
          <View style={styles.innerCard}>
            {/* Watermark logo halus di tengah */}
            {props.logoUrl ? (
              <View style={styles.watermarkWrap}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={props.logoUrl} style={styles.watermarkImg} />
              </View>
            ) : null}

            {/* Kop Sertifikat */}
            <View style={styles.letterhead}>
              <View style={styles.logoBox}>
                {props.logoUrl ? (
                  // eslint-disable-next-line jsx-a11y/alt-text
                  <Image src={props.logoUrl} style={styles.logoImg} />
                ) : null}
              </View>

              <View style={styles.letterheadCenter}>
                <Text style={styles.orgSubTitle}>
                  PROGRAM TAHFIDZ AL-QUR&apos;AN
                </Text>
                <Text style={styles.schoolTitle}>{props.schoolName}</Text>
                <Text style={styles.schoolAddress}>{props.schoolAddress}</Text>
              </View>

              <View style={styles.logoBox}>
                {props.logoUrl ? (
                  // eslint-disable-next-line jsx-a11y/alt-text
                  <Image src={props.logoUrl} style={styles.logoImg} />
                ) : null}
              </View>
            </View>

            {/* Judul & Nomor Seri */}
            <View style={styles.titleBlock}>
              <Text style={styles.mainTitle}>SERTIFIKAT</Text>
              <Text style={styles.certNumber}>
                NOMOR : {props.certificateNumber}
              </Text>
            </View>

            {/* Nama Penerima & Pita Capaian */}
            <View style={styles.bodyBlock}>
              <Text style={styles.givenLabel}>
                Sertifikat ini diberikan kepada:
              </Text>
              <Text style={styles.studentName}>{props.studentName}</Text>
              <Text style={styles.studentMeta}>
                NIS: {props.studentNis} &bull; Kelas / Kelompok:{" "}
                {props.groupName}
              </Text>

              <Text style={styles.asLabel}>
                Atas capaian dan kelulusannya pada:
              </Text>
              <View style={styles.achievementRibbon}>
                <Text style={styles.achievementRibbonText}>
                  {props.achievementType}
                </Text>
              </View>

              <Text style={styles.descriptionText}>
                {props.title} dengan predikat / nilai akhir{" "}
                <Text style={styles.predicateBold}>
                  {props.predicateOrScore}
                </Text>{" "}
                yang diselenggarakan oleh {props.schoolName}.
              </Text>
            </View>

            {/* Footer Tanda Tangan */}
            <View style={styles.footerRow}>
              <View style={styles.sigCol}>
                <Text style={styles.sigDate}> </Text>
                <Text style={styles.sigRole}>Koordinator Tahfidz</Text>
                {props.coordinatorSignatureUrl ? (
                  // eslint-disable-next-line jsx-a11y/alt-text
                  <Image
                    src={props.coordinatorSignatureUrl}
                    style={styles.sigImage}
                  />
                ) : (
                  <View style={styles.sigSpacer} />
                )}
                <Text style={styles.sigName}>{props.coordinatorName}</Text>
                <Text style={styles.sigSub}>{props.schoolName}</Text>
              </View>

              <View style={styles.sigCol}>
                <Text style={styles.sigDate}>
                  Jepara, {props.issuedDateFormatted}
                </Text>
                <Text style={styles.sigRole}>Mengetahui, Kepala Sekolah</Text>
                {props.signatureUrl ? (
                  // eslint-disable-next-line jsx-a11y/alt-text
                  <Image src={props.signatureUrl} style={styles.sigImage} />
                ) : (
                  <View style={styles.sigSpacer} />
                )}
                <Text style={styles.sigName}>{props.leaderName}</Text>
                <Text style={styles.sigSub}>{props.schoolName}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
