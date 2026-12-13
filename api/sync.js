export default async function handler(req, res) {
  const vnHour = new Date(Date.now() + 7 * 3600 * 1000).getUTCHours();
  if (vnHour === 0) return res.status(200).json({ message: "Dang nghi 00:00 - 01:00" });

  const AWARDS = ["25","26","27","28","29","30","31","32","33","34","35","36","37","38","41","42"];
  const BASE = "https://voting.net-solutions.vn/voting-backend/v1/vote/IjxdmHfe/final-candidates-count";
  const SUPABASE_URL = "https://jggmwyjisgajeeosuemq.supabase.co";
  const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpnZ213eWppc2dhamVlb3N1ZW1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMzIxMDEsImV4cCI6MjExMjcwODEwMX0.v5JoDEvKWB-hCmGuSzI7FI-goGrddJLo4jrQ7PRwLdY";

  const rows = [];
  for (const id of AWARDS) {
    try {
      const r = await fetch(`${BASE}?awards=${id}&sortBy=3&order=3`, {
        headers: { "Origin": "https://weyoung.vn", "Referer": "https://weyoung.vn/", "User-Agent": "Mozilla/5.0" }
      });
      const j = await r.json();
      if (j?.data?.finalCandidates) {
        const top5 = j.data.finalCandidates
          .sort((a, b) => b.voteCount - a.voteCount)
          .slice(0, 5)
          .map(x => ({
            id: x.finalCandidate.id,
            name: x.finalCandidate.name,
            avatar: x.finalCandidate.avatar,
            votes: x.voteCount,
            mult: x.voteMultiplier || 1
          }));
        rows.push({ award_id: id, top5 });
      }
    } catch (e) {}
  }

  if (!rows.length) return res.status(502).json({ error: "Khong lay duoc du lieu tu WeYoung" });

  const sb = await fetch(`${SUPABASE_URL}/rest/v1/vote_snapshots`, {
    method: "POST",
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      "Prefer": "return=minimal"
    },
    body: JSON.stringify(rows)
  });

  const errText = sb.ok ? null : await sb.text();
  return res.status(200).json({ saved: rows.length, supabase_status: sb.status, error: errText });
}
