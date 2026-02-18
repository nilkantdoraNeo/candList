const express = require('express');
const multer = require('multer');
const cors = require('cors');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');
const { createGoogleMeetEvent } = require("./google");
const nodemailer = require("nodemailer");

dotenv.config();

// ------------------------
// SUPABASE CONFIG
// ------------------------
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const app = express();
app.use(cors());
app.use(express.json());
const upload = multer();

// ------------------------
// GMAIL SMTP CONFIG
// ------------------------
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS
  }
});


// ----------------------------------------------------
// UPLOAD RESUME API
// ----------------------------------------------------
app.post('/upload', upload.single('resume'), async (req, res) => {
  try {
    const file = req.file;
    const body = req.body || {};

    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    const path = `resumes/${Date.now()}_${file.originalname}`;

    const { error: uploadError } = await supabase.storage
      .from('resumes')
      .upload(path, file.buffer, { contentType: file.mimetype });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return res.status(500).json({ error: uploadError.message || uploadError });
    }

    const { data: publicData } = supabase.storage.from('resumes').getPublicUrl(path);
    const resumeUrl = publicData?.publicUrl || null;

    const record = {
      name: body.name,
      email: body.email,
      phone: body.phone,
      last_ctc: body.lastCtc || null,
      expected_ctc: body.expectedCtc || null,
      notice_period: body.noticePeriod || null,
      notice_end_date: body.noticeEndDate || null,
      resume_url: resumeUrl,
      current_location: body.current_location || null,
      status: 5,
      created_at: new Date().toISOString(),
    };

    const { error: insertError } = await supabase.from('candidates').insert([record]);
    if (insertError) {
      console.error('Insert error:', insertError);
      return res.status(500).json({ error: insertError.message || insertError });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Upload server error:', err);
    res.status(500).json({ error: String(err) });
  }
});


// ----------------------------------------------------
// SCHEDULE INTERVIEW API
// ----------------------------------------------------
app.post("/scheduleInterview", async (req, res) => {
  try {
    const body = req.body;

    const start = body.start || `${body.date}T${body.time}:00`;
    const endObj = new Date(start);
    endObj.setMinutes(endObj.getMinutes() + Number(body.duration));
    const end = endObj.toISOString();

    // 1️⃣ CREATE MEET LINK (NO ATTENDEES)
    const meetLink = await createGoogleMeetEvent({
      title: `Interview: ${body.candidate_name}`,
      start,
      end
    });

    // 2️⃣ SAVE TO SUPABASE
    await supabase.from("interviews").insert({
      candidate_id: body.candidate_id,
      interviewer_name: body.interviewer_name,
      interviewer_email: body.interviewer_email,
      scheduled_at: start,
      duration_minutes: body.duration,
      meet_link: meetLink,
    });

    // 3️⃣ SEND EMAIL MANUALLY
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: [body.candidate_email, body.interviewer_email],
      subject: "Interview Scheduled",
      html: 
      // `
      //   <h2>Your interview has been scheduled</h2>
      //   <p><b>Candidate:</b> ${body.candidate_name}</p>
      //   <p><b>Interviewer:</b> ${body.interviewer_name}</p>
      //   <p><b>Date:</b> ${body.date}</p>
      //   <p><b>Time:</b> ${body.time}</p>
      //   <p><b>Meet Link:</b> <a href="${meetLink}">${meetLink}</a></p>
      //   <p>Please join on time.</p>
      // `
      `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; 
      background: #ffffff; border-radius: 10px; border: 1px solid #e6e6e6;">
    
    <h2 style="text-align:center; color:#333;">🧭 Interview Scheduled</h2>

    <p style="font-size:16px; color:#444;">
      Hello <strong>${body.candidate_name}</strong>,
    </p>

    <p style="font-size:15px; color:#444;">
      Your interview has been successfully scheduled. Below are the details:
    </p>
    <div style="background:#f7f7f7; padding:15px; border-radius:8px; margin-top:15px;">
      <p><strong>👤 Candidate:</strong> ${body.candidate_name}</p>
      <p><strong>🧑‍💼 Interviewer:</strong> ${body.interviewer_name}</p>
      <p><strong>🧭 Date:</strong> ${body.date}</p>
      <p><strong>⏰ Time:</strong> ${body.time}</p>
      <p><strong>⏳ Duration:</strong> ${body.duration} minutes</p>
    </div>

    <div style="text-align:center; margin-top:25px;">
      <a href="${meetLink}" 
         style="background:#007bff; color:white; padding:12px 20px; border-radius:6px; 
                text-decoration:none; font-size:16px; display:inline-block;">
        Join Google Meet
      </a>
    </div>

    <p style="font-size:14px; color:#666; margin-top:20px;">
      Please join 5 minutes early to ensure a smooth start.
    </p>

    <hr style="margin-top:25px;">
    <p style="font-size:12px; color:#999; text-align:center;">
      This is an automated email from MimioTech Recruitment Portal. Please do not reply.
    </p>

  </div>
`
    });

    res.json({ ok: true, meetLink });

  } catch (err) {
    console.error(err);
    res.json({ ok: false, error: err.message });
  }
});


// ----------------------------------------------------
const port = process.env.PORT || 3333;
app.listen(port, () => console.log(`Server running on port ${port}`));
