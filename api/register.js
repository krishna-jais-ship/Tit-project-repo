export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name, phone, consent } = req.body || {};

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.length > 60 ||
    typeof phone !== "string" ||
    !/^\+91[6-9]\d{9}$/.test(phone) ||
    consent !== true
  ) {
    return res.status(400).json({ error: "Invalid details" });
  }

  try {
    const response = await fetch(
      `${process.env.SUPABASE_URL}/rest/v1/students`,
      {
        method: "POST",
        headers: {
          apikey: process.env.SUPABASE_SECRET_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone
        })
      }
    );

  if (!response.ok) {
  const error = await response.json();

  console.error("Supabase error:", {
    status: response.status,
    code: error.code,
    message: error.message
  });

  return res.status(500).json({
    error: "Data save failed"
  });
}

    return res.status(200).json({ success: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
}