# Video Agent: Facebook, Instagram আর YouTube-এর জন্য অটো ভিডিও

এজেন্ট নিজে থেকে:
1. আজ বাংলাদেশে কী ট্রেন্ডিং তা খুঁজে বের করে (Google Trends BD + প্রথম আলো), আর AI সেখান থেকে কার্টুনের উপযোগী একটা টপিক বাছে। চাইলে নিজেও টপিক দিতে পারেন।
2. AI দিয়ে বাংলা স্ক্রিপ্ট, ক্যাপশন আর হ্যাশট্যাগ লেখে (Gemini, ফ্রি)
3. বাংলা ভয়েস তৈরি করে (edge-tts, ফ্রি, কোনো key লাগে না)
4. প্রতিটা দৃশ্যের জন্য AI কার্টুন ছবি আঁকে (Pollinations, ফ্রি), আর তাতে zoom/pan মোশন দেয়। স্টক ভিডিও চাইলে `VIDEO_STYLE=stock` দিন।
5. সাবটাইটেলসহ 1080x1920 ভিডিও বানায় (FFmpeg)
6. Facebook Page-এ Reel হিসেবে পোস্ট করে। Instagram আর YouTube-ও যোগ করা যায় (`.env`-এ `PLATFORMS`)।

> এখন শুধু Facebook চালু আছে (`PLATFORMS=facebook`)। এর জন্য শুধু ধাপ ১ আর ধাপ ২ করলেই হবে, ধাপ ৩ (YouTube) বাদ দিতে পারেন।

> সব কমান্ড এই ফোল্ডার থেকে PowerShell-এ চালাবেন:
> `cd "C:\Users\Mohammad Badhon\OneDrive\Documents\AI Reply Agent\VideoAgent"`

---

## ধাপ ১: ফ্রি API key সংগ্রহ (১০ মিনিট)

`.env` ফাইলটা Notepad দিয়ে খুলে key-গুলো বসান।

| কী | কোথায় পাবেন | `.env`-এ কোথায় বসাবেন |
|---|---|---|
| Gemini key | https://aistudio.google.com → **Get API key** | `GEMINI_API_KEY=` |
| Pexels key | https://www.pexels.com/api → ফ্রি অ্যাকাউন্ট খুলে **Your API Key** | `PEXELS_API_KEY=` |

Pexels key না দিলেও ভিডিও তৈরি হবে, তখন স্টক ফুটেজের বদলে রঙিন ব্যাকগ্রাউন্ড থাকবে।

> ⚠️ কোনো key বা token কখনো চ্যাটে, ফেসবুকে বা অন্য কারো সাথে শেয়ার করবেন না। শুধু `.env` ফাইলে রাখবেন।

**টেস্ট করুন:**
```
.venv\Scripts\python.exe agent.py make "শীতকালে সুস্থ থাকার ৫টি সহজ উপায়"
```
সব ভিডিও জমা হবে **`Videos`** ফোল্ডারে, নাম হবে তারিখ আর টাইটেল দিয়ে (যেমন `20261209_233832_শীতে-সুস্থ-থাকার-৩টি-সহজ-উপায়.mp4`)। প্রতিটা ভিডিওর স্ক্রিপ্ট, ছবি আর পোস্টের তথ্য থাকে `output\<তারিখ_সময়>\`-এ। এই ফোল্ডার মুছবেন না, নাহলে ভিডিওটা আর `post` করা যাবে না।

অন্য কোথাও (যেমন Desktop বা D ড্রাইভে) ভিডিও রাখতে চাইলে `.env`-এ দিন: `VIDEOS_DIR=D:\FB Videos`

নির্দিষ্ট একটা ভিডিও পোস্ট করতে ফাইলের পাথ দিন:
`.venv\Scripts\python.exe agent.py post "Videos\20261209_233832_শীতে-সুস্থ-থাকার-৩টি-সহজ-উপায়.mp4"`

---

## ধাপ ২: Facebook + Instagram সেটআপ (এক দিনেই হয়ে যায়)

App আপনার নিজের, আর আপনি নিজেই সেটার admin। তাই app **Development mode**-এ রেখেই নিজের Page আর Instagram-এ পোস্ট করা যায়, **App Review লাগে না।**

1. **Instagram অ্যাকাউন্টকে Professional (Business বা Creator) করুন**, তারপর আপনার Facebook Page-এর সাথে লিংক করুন (Page Settings → Linked accounts → Instagram)।
2. https://developers.facebook.com → **My Apps → Create App**। Use case-এ **Other** বেছে নিন, app type দিন **Business**।
3. App-এর **App settings → Basic** থেকে **App ID** আর **App Secret** কপি করে `.env`-এ বসান:
   `META_APP_ID=...` আর `META_APP_SECRET=...`
4. https://developers.facebook.com/tools/explorer খুলুন (Graph API Explorer):
   - ডান দিকে **Meta App**-এ আপনার app সিলেক্ট করুন
   - **Permissions**-এ এগুলো যোগ করুন:
     `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`, `business_management`
   - **Generate Access Token** চাপুন, লগইন করে আপনার Page আর Instagram সিলেক্ট করে অনুমতি দিন
   - তৈরি হওয়া টোকেনটা কপি করুন
5. এই কমান্ড চালান, টোকেন পেস্ট করুন আর Page-এর নম্বর দিন:
   ```
   .venv\Scripts\python.exe agent.py setup-meta
   ```
   এটা টোকেনকে স্থায়ী Page টোকেনে বদলে `FB_PAGE_ID`, `FB_PAGE_ACCESS_TOKEN` আর `IG_USER_ID` নিজে থেকেই `.env`-এ সেভ করে দেবে।

---

## ধাপ ৩: YouTube সেটআপ (এখানেই কয়েক সপ্তাহ অপেক্ষা লাগে)

1. https://console.cloud.google.com → উপরে প্রজেক্ট মেনু থেকে **New Project** তৈরি করুন।
2. **APIs & Services → Library**-তে গিয়ে **YouTube Data API v3** খুঁজে **Enable** করুন।
3. **OAuth consent screen** (Google Auth Platform):
   - **External** বেছে নিন, app-এর নাম আর আপনার ইমেইল দিন
   - **Audience / Test users**-এ নিজের Gmail যোগ করুন
   - তারপর **Publish app** চাপুন। না চাপলে প্রতি ৭ দিনে লগইন বাতিল হয়ে যাবে।
4. **Credentials → Create credentials → OAuth client ID** → টাইপ দিন **Desktop app** → **Download JSON**।
   ফাইলটার নাম বদলে `client_secret.json` রাখুন, তারপর এই ফোল্ডারে রাখুন।
5. লগইন করুন (ব্রাউজার খুলবে, আপনার চ্যানেলের অ্যাকাউন্ট সিলেক্ট করবেন):
   ```
   .venv\Scripts\python.exe agent.py youtube-login
   ```
   "Google hasn't verified this app" দেখালে **Advanced → Go to ... (unsafe)** চাপুন। app-টা আপনার নিজেরই, তাই এতে সমস্যা নেই।
6. **Audit-এর জন্য আবেদন করুন:** Google-এর **"YouTube API Services – Audit and Quota Extension Form"** পূরণ করুন।
   - Audit পাস না করা পর্যন্ত API দিয়ে আপলোড করা সব ভিডিও **private** থাকবে। এটাই কয়েক সপ্তাহের অপেক্ষা।
   - Audit চলার সময় চাইলে `.env`-এ `PLATFORMS=facebook,instagram` রাখতে পারেন।
   - ফ্রি কোটায় দিনে প্রায় ৬টা ভিডিও আপলোড করা যায়।

---

## প্রতিদিনের ব্যবহার

| কাজ | কমান্ড |
|---|---|
| আজকের ট্রেন্ডিং টপিকে কার্টুন ভিডিও | `.venv\Scripts\python.exe agent.py make --trending` |
| আজকের ট্রেন্ড লিস্ট আর AI কোনটা বাছল তা দেখা | `.venv\Scripts\python.exe agent.py trends` |
| সব সেটিংস ঠিক আছে কিনা দেখা | `.venv\Scripts\python.exe agent.py check` |
| নির্দিষ্ট টপিকে ভিডিও বানানো | `.venv\Scripts\python.exe agent.py make "টপিক"` |
| শেষ ভিডিওটা তিন জায়গায় পোস্ট করা | `.venv\Scripts\python.exe agent.py post latest` |
| `topics.txt` থেকে পরের টপিক নিয়ে ভিডিও বানানো | `.venv\Scripts\python.exe agent.py auto` |
| নিজের লেখা স্ক্রিপ্ট দিয়ে ভিডিও বানানো | `.venv\Scripts\python.exe agent.py make --script examples\sample_script.json` |

- কোনো প্ল্যাটফর্মে পোস্ট ব্যর্থ হলে আবার `post` চালান। যেগুলোতে আগেই পোস্ট হয়েছে সেগুলো বাদ দিয়ে শুধু বাকিগুলোতে পোস্ট করবে।
- ব্যাকগ্রাউন্ড মিউজিক চাইলে `assets\music\` ফোল্ডারে কপিরাইট-মুক্ত mp3 রাখুন (যেমন YouTube Audio Library থেকে)।
- পুরুষ কণ্ঠ চাইলে `.env`-এ `TTS_VOICE=bn-BD-PradeepNeural` দিন।
- **কার্টুন ছবি:** ফ্রিতে প্রতি ৪৫ সেকেন্ডে একটা ছবি আঁকা যায়, তাই একটা ভিডিও বানাতে ৪-৬ মিনিট লাগে। https://enter.pollinations.ai থেকে ফ্রি key নিয়ে `POLLINATIONS_API_KEY`-তে দিলে দ্রুত হতে পারে। ছবিগুলো `output\<সময়>\images\`-এ সেভ থাকে।
- কার্টুনের ধরন বদলাতে `CARTOON_STYLE` বদলান, যেমন `3D Pixar style` বা `anime style`।
- **ট্রেন্ডিং টপিক:** Facebook কোনো ট্রেন্ড API দেয় না, তাই Google Trends আর নিউজ ফিড ব্যবহার করা হয়। মৃত্যু, দুর্ঘটনা, অপরাধ, রাজনীতি আর ধর্মীয় টপিক AI ইচ্ছা করে বাদ দেয়, কারণ এগুলো কার্টুনে বানালে অসম্মানজনক বা বিভ্রান্তিকর হতে পারে। `TOPIC_SOURCE=list` দিলে `auto` শুধু `topics.txt` থেকে টপিক নেবে।
- **অন্যের ভিডিওর অডিও ব্যবহার করবেন না।** এতে কপিরাইট স্ট্রাইক পড়ে, ভিডিও মিউট হয়ে যায়, এমনকি Page-ও বন্ধ হতে পারে। এজেন্ট নিজের AI ভয়েস ব্যবহার করে।

### প্রতিদিন অটো চালানো (Windows Task Scheduler)
নিচের কমান্ড একবার চালালে প্রতিদিন সকাল ১০টায় এজেন্ট চলবে (সেই সময় PC চালু থাকতে হবে):
```
$a = New-ScheduledTaskAction -Execute "C:\Users\Mohammad Badhon\OneDrive\Documents\AI Reply Agent\VideoAgent\run_daily.bat"; $t = New-ScheduledTaskTrigger -Daily -At 10am; Register-ScheduledTask -TaskName "VideoAgent" -Action $a -Trigger $t
```
লগ দেখা যাবে `logs\agent.log` ফাইলে।

`AUTO_POST=false` (ডিফল্ট) থাকলে এজেন্ট শুধু ভিডিও বানিয়ে থেমে যাবে। আপনি ভিডিওটা দেখে ঠিক থাকলে `post latest` চালাবেন। সব ঠিকঠাক চলছে নিশ্চিত হলে তবেই `AUTO_POST=true` করবেন।

---

## জরুরি সতর্কতা
- **AI ভুল তথ্য দিতে পারে।** পোস্টের আগে অন্তত শুরুর দিকে প্রতিটা ভিডিও নিজে দেখে নিন।
- **একই রকম ভিডিও গণহারে পোস্ট করবেন না।** YouTube আর Meta রিপিটেটিভ AI কন্টেন্টের রিচ আর monetization কমিয়ে দেয়। দিনে ১-৩টা ভালো ভিডিওই যথেষ্ট।
- **edge-tts অফিসিয়াল সার্ভিস নয়।** এটা Microsoft Edge-এর read-aloud ফিচার ব্যবহার করে, তাই কখনো বন্ধ হয়ে যেতে পারে। তখন Azure Speech-এর ফ্রি টায়ার বিকল্প হতে পারে।
- **Gemini-র ফ্রি টায়ারে** Google আপনার ইনপুট তাদের প্রোডাক্ট উন্নত করতে ব্যবহার করতে পারে। গোপন তথ্য টপিকে দেবেন না।
- `.env`, `client_secret.json` আর `youtube_token.json`-এ আপনার অ্যাকাউন্টের চাবি থাকে। এগুলো কাউকে দেবেন না।

## ফাইলগুলো
| ফাইল | কাজ |
|---|---|
| `agent.py` | মূল প্রোগ্রাম আর সব কমান্ড |
| `script_writer.py` | AI দিয়ে স্ক্রিপ্ট লেখা (Gemini / Claude) |
| `voice.py` | বাংলা ভয়েস তৈরি |
| `trends.py` | আজকের ট্রেন্ডিং টপিক খোঁজা আর বাছাই |
| `cartoon.py` | AI কার্টুন ছবি আঁকা |
| `footage.py` | Pexels থেকে স্টক ভিডিও আনা |
| `render.py` | FFmpeg দিয়ে ভিডিও আর সাবটাইটেল বানানো |
| `publishers/meta.py` | Facebook আর Instagram-এ পোস্ট |
| `publishers/youtube.py` | YouTube-এ আপলোড |
| `topics.txt` | অটো মোডের টপিক লিস্ট |

---

## কার্টুন মোশন-গ্রাফিক্স ভিডিও (Remotion)

ভেক্টর চরিত্র (বাইম মাছ, ব্যাঙ, জেলে, জাল), speech bubble, উপরে টাইটেল আর keyword tag, নিচে লাল-হাইলাইট সাবটাইটেল। প্রতিটা চরিত্রের আলাদা কণ্ঠ (edge-tts), সাথে সাউন্ড ইফেক্ট আর হালকা মিউজিক। কোনো পেইড API লাগে না।

প্রথমবার (শুধু একবার):

```
cd motion
npm install
cd ..
```

ভিডিও বানাতে:

```
.venv\Scripts\python.exe motion_video.py                      # নমুনা গল্প: examples/sample_motion.json
.venv\Scripts\python.exe motion_video.py my_story.json        # নিজের গল্প
```

তৈরি ভিডিও `Videos` ফোল্ডারে জমা হবে।

গল্পের ফরম্যাট `examples/sample_motion.json`-এ দেখুন। প্রতিটা দৃশ্যে থাকে:

- `tag`: উপরের keyword
- `bg`: ব্যাকগ্রাউন্ড (`pond`, `field`, `stage` বা `dry`)
- `lines`: কে কী বলবে, আর কোন শব্দ লাল হবে
- `actors`: চরিত্র কোথায় থাকবে, কখন ঢুকবে, কখন লাফ দেবে, মেজাজ (`sleep`, `shock`, `sweat`, `cry`, `laugh`)
- `bubbles`: speech bubble

সময় লেখার নিয়ম:

- `"L1+0.5"`: ২য় লাইন শুরুর ০.৫ সেকেন্ড পরে
- `"L0.end"`: ১ম লাইন শেষ হলে
- কোনো সংখ্যা দিলে: দৃশ্য শুরুর পর থেকে সেকেন্ড

প্রিভিউ আর এডিট করতে: `cd motion` তারপর `npm run studio`

### নিজের অডিও দিয়ে ভিডিও (ওয়াজ বা অন্য কোনো ক্লিপ)

১. অডিও থেকে কথা সময়সহ লেখা বের করুন। এর জন্য `.env`-এ `GEMINI_API_KEY` লাগবে।

```
.venv\Scripts\python.exe transcribe.py Audio\05.mp3
```

লেখাটা `Audio\transcripts\05.json`-এ জমা হবে। সাবটাইটেলের সময় অডিওর আসল বিরতির সাথে মিলিয়ে নেওয়া হয়।

২. গল্পের JSON বানান। নমুনা: `Audio\stories\01.json` থেকে `04.json`। নিজের অডিও মোডে নিয়ম একটু আলাদা:

- উপরে `"audio": "Audio/05.mp3"` দিন
- প্রতিটা দৃশ্যে `"start"` দিন (অডিওর কত সেকেন্ডে দৃশ্য শুরু)
- প্রতিটা লাইনে `"start"` আর `"end"` দিন
- TTS আর আলাদা মিউজিক থাকে না, শুধু হালকা সাউন্ড ইফেক্ট বাজে

৩. ভিডিও বানান:

```
.venv\Scripts\python.exe motion_video.py Audio\stories\05.json
```

যে চরিত্র আর জিনিস ব্যবহার করা যায়:

- **চরিত্র:**
  - `person`: হুজুর, দাদা, আব্বা ইত্যাদি। `look` দিয়ে দাড়ি, টুপি, জামা বদলানো যায়। `poses` দিয়ে হাতের ভঙ্গি: `raise`, `point`, `both-up`, `call`, `wave`, `shiver`, `hold`
  - `crowd` (শ্রোতার সারি), `shadow` (ছায়া), `cow`, `bike`
  - `eel`, `frog`, `fisherman`
- **জিনিস:** `podium`, `stake`, `net`, `pad`, `sign`, `card` (সিলসহ), `calendar`, `clock`, `gauge`, `pump`, `stairs`
- **ব্যাকগ্রাউন্ড:** `stage`, `pond`, `field`, `road`, `night`, `wall`, `dry`

### মাহফিল লুক (ডেমো ভিডিওর ধরন)

গল্পের JSON-এর উপরে `"look": "mahfil"` দিলে ভিডিওটা এভাবে বানানো হয়:

- মাহফিলের মঞ্চ: উপরে শামিয়ানা, রঙিন বাতি, কাঠের মেঝে
- বড় করে আঁকা হুজুর, পোডিয়াম আর মাইকের পেছনে
- সামনের সারিতে শ্রোতা
- গাঢ় নীল সাবটাইটেল বক্স, সোনালি বর্ডার
- উপরের টাইটেল আর ট্যাগ থাকে না

নমুনা: `Audio\stories\05.json` আর `06.json`।

- **ব্যাকগ্রাউন্ড:** `"bg": "mahfil"`। রং বদলাতে `"tint"`: `green`, `maroon` (রাগ), `navy`, `sunset` (স্বপ্ন), `night` (দুঃখ)।
- **`hujur`:**
  - `poses`: `rest`, `finger`, `three`, `open`, `both-up`, `fist`, `point`, `cup`, `sip`, `pour` (চা ঢালা), `vip`, `puff`, `hide` (বিড়ি টানা)
  - `moods`: `idle`, `angry`, `smug`, `laugh`, `shock`, `sweat`, `cry`
  - কালো চশমা লাগলে `"look": {"glasses": true}`
  - প্রতিটা ভিডিওতে আলাদা হুজুর রাখতে `look` বদলান:
    - `cap`: `tupi`, `pagri` (পাগড়ি), `net` (জালি টুপি)
    - `capColor`: পাগড়ি বা টুপির পট্টির রং
    - `beard`: `black`, `white`, `grey`
    - `beardStyle`: `full` বা `trim` (ছাঁটা দাড়ি)
    - `shirt`: কোট বা পাঞ্জাবির রং
    - `vest`: মাঝের পট্টির রং; সাদা পাঞ্জাবির জন্য `"none"`
    - `shawl`: চাদরের রং; চাদর না চাইলে `"none"`
    - `skin`: গায়ের রং
    - `specs`: সাধারণ চশমা
    - `face`: `round` বা `long`
    - নমুনা: `05.json` (সাদা পাগড়ি) আর `07.json` (সাদা দাড়ি, চশমা)
- **`audience`:** সামনের সারির শ্রোতা।
  - `"text": "ঠিক!!"` আর `"signAt"` দিলে ওই সময়ে প্ল্যাকার্ড ওঠে
  - `"signUntil"` দিলে ওই সময়ে নামে
  - `cheer` আর `laugh` মুডে নড়াচড়া করে
- **`sticker`:** উপরে ভেসে ওঠা লেখা। `"style"` হতে পারে `burst` (হলুদ তারা), `tag` (লাল লেবেল), `label`, `thought` (চিন্তার মেঘ), `card`। লেখা ভাঙতে `\n` দিন।
- **সাবটাইটেল:** শ্রোতার কথা বা "(জনতার হাসি)" জাতীয় নোট হলুদ বক্সে দেখাতে লাইনে `"box": "yellow"` দিন।
