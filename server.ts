import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const PORT = 3000;
const app = express();

app.use(express.json({ limit: "15mb" }));

// Lazy Gemni initialization helper
let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.warn("WARNING: GEMINI_API_KEY is not defined in the environment variables.");
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Check API Key Status endpoint
app.get("/api/config-status", (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY;
  res.json({
    hasGeminiKey: hasKey,
    message: hasKey 
      ? "Sistem siap dengan Kecerdasan Buatan (GreenChain AI Active)." 
      : "Menggunakan Mesin Simulasi Aturan Lokal. Hubungkan Kunci API Gemini Anda di panel Secrets untuk mengaktifkan AI penuh."
  });
});

// Mock/Local Rule-Based matching engine in case AI key is missing or calls fail.
// This guarantees 100% operation, reliability, and immediate speed.
function runLocalMatchingEngine(rawText: string) {
  // Parse simple weights or items from text
  const textLower = rawText.toLowerCase();
  
  // Find numbers followed by "kg" or "kilo"
  const matchesKg = rawText.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilogram)/gi) || [];
  let parsedTotal = 0;
  matchesKg.forEach(m => {
    const num = parseFloat(m.replace(/[^\d.]/g, ''));
    if (!isNaN(num)) parsedTotal += num;
  });

  if (parsedTotal === 0) {
    parsedTotal = 150; // default backup fallback
  }

  // Create mock suppliers from found or simulated elements
  const detectedSuppliers = [];
  if (textLower.includes("pasar") || textLower.includes("sayur") || textLower.includes("buah")) {
    detectedSuppliers.push({
      supplierName: "Pasar Rakyat Induk",
      wasteType: "Sayur & Buah Afkir",
      amountKg: Math.round(parsedTotal * 0.4) || 60,
      recommendedProcessor: "Instalasi Kompos Lestari",
      processorCategory: "Pengompos",
      reason: "Limbah sayur & buah memiliki rasio C/N moderat dan kelembaban tinggi, sangat unggul untuk komposting aerob cepat.",
      priority: "High"
    });
  }
  if (textLower.includes("resto") || textLower.includes("piring") || textLower.includes("makanan") || textLower.includes("selera") || textLower.includes("warung")) {
    detectedSuppliers.push({
      supplierName: "Restoran Selera Nusantara",
      wasteType: "Sisa Makanan Matang (Food Leftovers)",
      amountKg: Math.round(parsedTotal * 0.35) || 50,
      recommendedProcessor: "Peternak Bebek & Entok Berkah",
      processorCategory: "Peternak",
      reason: "Mengandung protein & nutrisi tinggi yang aman diolah ulang menjadi pakan ternak unggas setelah pemanasan.",
      priority: "High"
    });
  }
  if (textLower.includes("kantin") || textLower.includes("nasi") || textLower.includes("lauk")) {
    detectedSuppliers.push({
      supplierName: "Kantin Universitas Harmoni",
      wasteType: "Sisa Nasi & Sayur Lauk Berkuah",
      amountKg: Math.round(parsedTotal * 0.25) || 40,
      recommendedProcessor: "Sistem Biogas Rumah Tangga",
      processorCategory: "Produsen Biogas",
      reason: "Kadar air tinggi dan cepat terfermentasi anaerob, sangat ideal menghasilkan gas metana pembakar kompor.",
      priority: "Medium"
    });
  }

  // If none detected, populate 3 standard elements
  if (detectedSuppliers.length === 0) {
    detectedSuppliers.push(
      {
        supplierName: "Restoran Selera Nusantara",
        wasteType: "Limbah Dapur & Sisa Makan",
        amountKg: Math.round(parsedTotal * 0.4) || 60,
        recommendedProcessor: "Peternak Itik Bapak Rois",
        processorCategory: "Peternak",
        reason: "Sisa bahan makanan bernutrisi tinggi dapat diolah menjadi pakan tambahan ternak yang kaya asam amino.",
        priority: "High"
      },
      {
        supplierName: "Pasar Sayur Indah",
        wasteType: "Sisa Sayur Hijau & Kulit Buah Bawang",
        amountKg: Math.round(parsedTotal * 0.4) || 60,
        recommendedProcessor: "Koperasi Pupuk Organik Tani Jaya",
        processorCategory: "Pengompos",
        reason: "Sangat baik dicampur sekam padi untuk dekomposisi pupuk organik padat kaya nitrogen.",
        priority: "High"
      },
      {
        supplierName: "Kantin Sekolah Sehat",
        wasteType: "Ampas Tahu, Tempe & Sisa Cuci Beras",
        amountKg: Math.round(parsedTotal * 0.2) || 30,
        recommendedProcessor: "Biodigester Komunitas Karang Taruna",
        processorCategory: "Produsen Biogas",
        reason: "Nutrisi organik cair memicu aktivitas bakteri anaerobik secara optimal untuk produksi biogas konstan.",
        priority: "Medium"
      }
    );
  }

  // Re-calculate based on calculated elements
  const actualTotal = detectedSuppliers.reduce((sum, item) => sum + item.amountKg, 0);
  const carbonReduced = parseFloat((actualTotal * 2.5).toFixed(1));

  // Build local distribution metrics
  const wasteDistribution = [
    { categoryName: "Sisa Makanan Basah", amountKg: Math.round(actualTotal * 0.45), percentage: 45 },
    { categoryName: "Kulit Buah/Sayur Hijau", amountKg: Math.round(actualTotal * 0.35), percentage: 35 },
    { categoryName: "Sisa Gorengan / Jelantah", amountKg: Math.round(actualTotal * 0.1), percentage: 10 },
    { categoryName: "Daun Ranting Humus", amountKg: Math.round(actualTotal * 0.1), percentage: 10 }
  ];

  const nowString = new Date().toISOString().split("T")[0];

  // Markdown Report matching the exact required structure
  let reportText = `### 🌱 LAPORAN ANALISIS SUSTAINABILITY GREENCHAIN
**${nowString} (Simulasi Lokal)**

#### 1. Ringkasan Eksekutif Dampak Lingkungan
* Total Limbah Organik yang Berhasil Diproses: **${actualTotal}** Kg
* Estimasi Emisi Karbon (CO2e) yang Berhasil Dikurangi: **${carbonReduced}** Kg CO2e

#### 2. Hasil Smart Matching Engine (Rekomendasi Distribusi)
`;

  detectedSuppliers.forEach(item => {
    reportText += `* **${item.supplierName}** -> Sangat cocok dialokasikan ke **${item.recommendedProcessor} (${item.processorCategory})** karena jenis limbahnya berupa **${item.wasteType}** [Alasan: ${item.reason}].\n`;
  });

  reportText += `
#### 3. Insight Bisnis & Rekomendasi Strategis (To-Be Process)
* **Logistik Terjadwal Harian**: Melakukan pengangkutan limbah sisa makanan restoran pada pagi hari sebelum pukul 09.00 untuk menghindari dekomposisi awal yang menghasilkan bau menyengat serta menurunkan kualitas nutrisi bagi ternak.
* **Separasi Sumber di UMKM**: Mengedukasi mitra kantin untuk memisahkan limbah basah dengan sisa bumbu cair asing (minyak, kuah asam tinggi) karena berpotensi mengganggu tingkat keasaman tanah kompos jika terlalu berlebihan.
* **Integrasi Biodigester Lokal**: Menggabungkan ampas tahu dan ampas kelapa untuk memperkaya keragaman bakteri di digester biogas guna menaikkan efisiensi gas bakar hingga 15%.
`;

  const insights = [
    {
      title: "Logistik Terjadwal Harian",
      category: "Optimasi Supply Chain",
      description: "Pengangkutan terjadwal limbah sisa piring restoran guna menjaga kualitas fisik limbah organik pakan.",
      to_be_process: "Supplier menyiapkan wadah kedap air. Armada menjemput tiap pukul 08:30 pagi. Distribusi ke peternak ayam & bebek dalam < 2 jam.",
      potential_impact: "Menghindari kontaminasi lalat, meningkatkan kepuasan peternak, dan menghentikan bau amonia di hulu.",
      challenge_level: "Easy"
    },
    {
      title: "Separasi Sumber di Hulu Mitra UMKM",
      category: "Standardisasi Mutu",
      description: "Pendidikan pemisahan bahan berkuah berminyak tinggi dari sayuran hijau segar agar komposting berjalan aerob secara ideal.",
      to_be_process: "Pemasangan ember filter ganda di dapur restoran. Sampah sayuran masuk ember hijau, kuah kuah berminyak ditampung wadah jelantah.",
      potential_impact: "Meningkatkan kecepatan pembentukan humus kompos hingga 20% dan mengurangi kegagalan dekomposisi komposter.",
      challenge_level: "Medium"
    },
    {
      title: "Sinergi Biodigester Komunitas",
      category: "Energi Mandiri",
      description: "Mengoptimalkan pembuangan sisa tepung/nasi ke digester biogas pemukiman untuk menaikkan volume produksi api biru kompor.",
      to_be_process: "Instalasi bak kontrol feeding biogas di samping kantin. Penuangan berkala disertai pengenceran air cucian beras.",
      potential_impact: "Mengurangi pengeluaran pembelian gas LPG tabung melon bagi pengolah kantin sirkular.",
      challenge_level: "Hard"
    }
  ];

  return {
    reportText,
    totalLimbahKg: actualTotal,
    totalCarbonReducedKg: carbonReduced,
    wasteDistribution,
    matchedItems: detectedSuppliers,
    insights
  };
}

// Organic Waste Analysis API (Full AI with Gemini)
app.post("/api/greenchain/analyze", async (req, res) => {
  const { rawData, mockMode = false } = req.body;

  if (!rawData || String(rawData).trim().length < 5) {
    return res.status(400).json({ 
      error: "Data pasokan limbah tidak valid atau terlalu pendek. Silakan berikan deksripsi teks atau data CSV." 
    });
  }

  // Handle optional or forced simulation
  if (mockMode || !process.env.GEMINI_API_KEY) {
    console.log("Using local matching engine fallback.");
    const result = runLocalMatchingEngine(rawData);
    return res.json({ ...result, usingFallback: !process.env.GEMINI_API_KEY });
  }

  const client = getAiClient();
  if (!client) {
    // Graceful fallback if initialization failed
    const result = runLocalMatchingEngine(rawData);
    return res.json({ ...result, usingFallback: true });
  }

  try {
    const todayStr = new Date().toISOString().split("T")[0];

    const prompt = `
Anda adalah GreenChain AI Analyst, pakar Ekonomi Sirkular (Circular Economy) dan Analis Data Keberlanjutan.
Analisis data pasokan limbah organik berikut ini untuk melakukan pencocokan cerdas (smart matching) dan hitung metrik keberlanjutan.

Data Pasokan Mentor/Limbah Organik Mentah:
\`\`\`
${rawData}
\`\`\`

FORMULA DAMPAK LINGKUNGAN YANG HARUS DIikuti:
- 1 Kg limbah organik yang diselamatkan menghindari sekitar 2.5 Kg emisi CO2e.
- Jika volume gas/energi ditanyakan secara sekunder, asumsikan 1 Kg limbah organik menghasilkan sekitar 0.15 m3 biogas atau 0.2 kWh listrik (opsional tambahan).

FORMAT OUT PUT LAPORAN YANG HARUS ANDA HASILKAN:
Pastikan Anda mematuhi struktur ini persis (di dalam kolom "reportText"):
### 🌱 LAPORAN ANALISIS SUSTAINABILITY GREENCHAIN
**[Tanggal Laporan: letakkan tanggal saat ini yaitu ${todayStr}]**

#### 1. Ringkasan Eksekutif Dampak Lingkungan
* Total Limbah Organik yang Berhasil Diproses: [Jumlah total dari kalkulasi] Kg
* Estimasi Emisi Karbon (CO2e) yang Berhasil Dikurangi: [Jumlah total * 2.5] Kg CO2e

#### 2. Hasil Smart Matching Engine (Rekomendasi Distribusi)
* [Setiap Pemasok] -> Sangat cocok dialokasikan ke [Pihak Pengolah seperti: Peternak, Pengompos, atau Produsen Biogas] karena jenis limbahnya berupa [jenis limbah yang sesuai]. Berikan detail ringkas kenapa ini cocok.

#### 3. Insight Bisnis & Rekomendasi Strategis (To-Be Process)
* Tuliskan 2-3 poin analisis mendalam mengenai tren pasokan limbah terkini dan rekomendasi keputusan bisnis untuk meningkatkan efisiensi supply chain hijau ini. Gunakan istilah "To-Be Process" untuk menjelaskan langkah operasional transisinya.

Persyaratan Tambahan:
- Berikan respon dalam data terstruktur JSON sesuai format schema guna memudahkan visualisasi UI yang menakjubkan di dashboard.
- Hitung total berat dengan logis dari dataset yang dikirimkan. Jika tidak ada angka eksplisit, buat taksiran berbasis ilmu analisis data limbah (porsi rumah tangga/restoran normal).
`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Anda adalah analis data sirkular profesional. Bahasa keluaran Anda wajib menggunakan Bahasa Indonesia yang formal, meyakinkan, cerdas, bernada bisnis hijau namun sangat aplikatif bagi pelaku UMKM.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reportText: {
              type: Type.STRING,
              description: "Teks Laporan lengkap dalam format Markdown sesuai struktur dan format Indonesia yang diminta."
            },
            totalLimbahKg: {
              type: Type.NUMBER,
              description: "Jumlah total limbah organik yang diselamatkan (dalam kilogram)."
            },
            totalCarbonReducedKg: {
              type: Type.NUMBER,
              description: "Total dekarbonisasi karbon (totalLimbahKg * 2.5) dalam kilogram CO2e."
            },
            wasteDistribution: {
              type: Type.ARRAY,
              description: "Kategori sebaran tipe limbah untuk grafik pie/donat.",
              items: {
                type: Type.OBJECT,
                properties: {
                  categoryName: { type: Type.STRING },
                  amountKg: { type: Type.NUMBER },
                  percentage: { type: Type.NUMBER }
                },
                required: ["categoryName", "amountKg", "percentage"]
              }
            },
            matchedItems: {
              type: Type.ARRAY,
              description: "Detail pasangan supply-matching.",
              items: {
                type: Type.OBJECT,
                properties: {
                  supplierName: { type: Type.STRING },
                  wasteType: { type: Type.STRING },
                  amountKg: { type: Type.NUMBER },
                  recommendedProcessor: { type: Type.STRING },
                  processorCategory: { type: Type.STRING, description: "Kategori pengolah wajib salah satu: 'Peternak' atau 'Pengompos' atau 'Produsen Biogas'" },
                  reason: { type: Type.STRING },
                  priority: { type: Type.STRING, description: "Tingkat kepentingan pengangkutan: 'High' | 'Medium' | 'Low'" }
                },
                required: ["supplierName", "wasteType", "amountKg", "recommendedProcessor", "processorCategory", "reason", "priority"]
              }
            },
            insights: {
              type: Type.ARRAY,
              description: "Poin-poin rekomendasi operasional taktis.",
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  description: { type: Type.STRING },
                  to_be_process: { type: Type.STRING, description: "Langkah terperinci aksi To-Be Process." },
                  potential_impact: { type: Type.STRING, description: "Dampak keuangan atau manfaat hijau nyata." },
                  challenge_level: { type: Type.STRING, description: "Status kesulitan: 'Mudah' | 'Sedang' | 'Sulit'" }
                },
                required: ["title", "category", "description", "to_be_process", "potential_impact", "challenge_level"]
              }
            }
          },
          required: ["reportText", "totalLimbahKg", "totalCarbonReducedKg", "wasteDistribution", "matchedItems", "insights"]
        }
      }
    });

    const parsedData = JSON.parse(response.text.trim());
    return res.json({ ...parsedData, usingFallback: false });
  } catch (error: any) {
    console.error("Gemini organic waste analyzer failed:", error);
    // Failure graceful recovery
    const result = runLocalMatchingEngine(rawData);
    res.json({ ...result, usingFallback: true, apiError: error.message });
  }
});


// Start full-stack service
async function startServer() {
  // Dev vs production routing middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Ensure the server binds perfectly on port 3000 and 0.0.0.0
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GreenChain Express server active on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Critical: Failed to start GreenChain server:", err);
});
