import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

export interface RecapPdfRow {
  date: string;
  nis: string;
  studentName: string;
  groupName: string;
  attendance: string;
  punctuality: string;
  logType: string;
  memorization: string;
  fluency: string;
  tajwid: string;
  makhroj: string;
  notes: string;
}

const styles = StyleSheet.create({
  page: {
    padding: 24,
    fontSize: 8.5,
    fontFamily: "Helvetica",
    color: "#0F172A",
  },
  header: {
    marginBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: "#047857",
    paddingBottom: 8,
  },
  schoolName: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#064E3B",
  },
  subtitle: {
    fontSize: 9.5,
    color: "#475569",
    marginTop: 2,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#047857",
    color: "#FFFFFF",
    fontWeight: "bold",
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  rowAlt: {
    backgroundColor: "#F8FAFC",
  },
  colDate: { width: "9%" },
  colNis: { width: "8%" },
  colName: { width: "16%" },
  colGroup: { width: "9%" },
  colAtt: { width: "8%" },
  colPunc: { width: "9%" },
  colMem: { width: "18%" },
  colScore: { width: "10%" },
  colNotes: { width: "13%" },
});

export function RecapPdfDocument({
  schoolName,
  periodLabel,
  rows,
}: {
  schoolName: string;
  periodLabel: string;
  rows: RecapPdfRow[];
}) {
  return (
    <Document title={`Rekap Tahfidz - ${schoolName}`}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.schoolName}>
            Laporan Rekap Setoran &amp; Absensi Tahfidz — {schoolName}
          </Text>
          <Text style={styles.subtitle}>
            Periode: {periodLabel} &bull; Total Catatan: {rows.length}
          </Text>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.colDate}>Tanggal</Text>
          <Text style={styles.colNis}>NIS</Text>
          <Text style={styles.colName}>Nama Siswa</Text>
          <Text style={styles.colGroup}>Kelas</Text>
          <Text style={styles.colAtt}>Hadir</Text>
          <Text style={styles.colPunc}>Ketekunan</Text>
          <Text style={styles.colMem}>Setoran Hafalan</Text>
          <Text style={styles.colScore}>K / T / M</Text>
          <Text style={styles.colNotes}>Catatan</Text>
        </View>

        {rows.map((r, i) => (
          <View key={i} style={[styles.row, i % 2 === 1 ? styles.rowAlt : {}]}>
            <Text style={styles.colDate}>{r.date}</Text>
            <Text style={styles.colNis}>{r.nis}</Text>
            <Text style={styles.colName}>{r.studentName}</Text>
            <Text style={styles.colGroup}>{r.groupName}</Text>
            <Text style={styles.colAtt}>{r.attendance}</Text>
            <Text style={styles.colPunc}>{r.punctuality}</Text>
            <Text style={styles.colMem}>
              {r.logType ? `${r.logType}: ` : ""}
              {r.memorization}
            </Text>
            <Text style={styles.colScore}>
              {r.fluency}/{r.tajwid}/{r.makhroj}
            </Text>
            <Text style={styles.colNotes}>{r.notes}</Text>
          </View>
        ))}
      </Page>
    </Document>
  );
}
