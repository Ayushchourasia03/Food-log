# Daily health log

Log what you eat and see calories, protein, carbs, fat and fibre add up through the day.
Includes about 260 Indian and everyday foods, barcode lookup, online search for packaged foods,
daily targets, and 7 and 30 day trend charts.

Everything here is free. It runs on your own computer, or online if you choose to host it. Each person has their own login. There is no paid service.

| Part | What it is | Cost |
| --- | --- | --- |
| App | Next.js 16, React 19, TypeScript, Tailwind CSS 4 | Free, open source |
| Database | SQLite file on your computer, or Turso when hosted online | Free |
| Packaged foods | Open Food Facts (barcode and name search) | Free, no key |
| Editor | VS Code | Free |

## Set up in VS Code

1. Install **Node.js LTS** (version 22.13 or newer) from https://nodejs.org. It is free.
   Install **VS Code** from https://code.visualstudio.com if you do not have it.
2. Unzip this folder. In VS Code choose **File > Open Folder** and pick it.
   Click **Install** if VS Code offers the recommended extensions.
3. Press **Ctrl+Shift+B** (**Cmd+Shift+B** on Mac) and choose **Start food log**.
   It installs the packages the first time, then starts the app.
4. Open http://localhost:3000 in your browser.

Prefer the terminal? Open one in VS Code (**Terminal > New Terminal**) and run:

```
npm install
npm run dev
```

Stop the app with Ctrl+C in that terminal.

If `npm run check` says Node is too old, install the current LTS from nodejs.org and reopen VS Code.
On Windows, if PowerShell refuses to run `npm`, use **Command Prompt** instead or run
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.

## Your data

Your log is one file: `data/food-log.db`, created the first time you open the app.
Copy that file to back it up. Install the **SQLite Viewer** extension in VS Code to look inside it.
Set `FOOD_LOG_DB=/path/to/file.db` to keep it somewhere else.

## Logging in

With Google set up (see below), the login page is one **Continue with Google** button. The first time someone
uses it, they get their own food log. Nobody can see anyone else's.

Without Google keys, or on a Wi-Fi address where Google does not work, the app uses usernames and passwords.
Forgotten passwords are reset with `npm run reset-password -- USERNAME`.

The first account created takes over any food logged before accounts were added.

## Pages

- **Home**: today at a glance, your streak, quick water, and food ideas that fit what is left (with a veg only switch).
- **Food**: log meals, save a meal to add again in one tap, or copy the day before.
- **Track**: water, sleep, steps, weight with a chart, workouts with estimated calories, and guided breathing.
- **Daily goals** and a **mood** check-in on Home. **Download my data** and **Delete account** on Profile.
- **Report**: the last 7 days, and food trends for 7 or 30 days.
- **Profile** (top right): your details, goal, targets and log out.

**Start counting steps** (Track page) uses the phone's motion sensor, and only while that screen is open and on: a
website cannot count in the background or read the phone's step history. Steps and sleep can also be typed in.
To open it like an app, tap **Install app on this phone** (on Home, Profile or the login page). iPhones show the
steps instead, as they do not allow a website to start the install.

## Adding a food that is not listed

Type its name. If the built-in list has nothing, the app searches Open Food Facts (packaged foods) by itself.
Home-cooked dishes are usually not there: use **Add it yourself**, and pick a rough size if you do not know the
calories. Saved foods appear under **My foods**.

With a free Gemini key (`GEMINI_API_KEY`, from https://aistudio.google.com/apikey) the Food page gets **Add any
food**: say it, photograph it, or type the food and how much, and it estimates the nutrition. A photo estimate is
rougher than a typed one. Voice needs a browser with speech recognition, such as Chrome or Safari. Set the key in `.env.local`, and on Vercel
under Environment Variables, then redeploy. On Google's free tier, the text you send may be used to improve their
products and may be read by reviewers. Each person can make 50 lookups a day.

## Daily targets

The first time someone logs in, the app asks their sex, age, weight, height, activity and aim, then suggests
calories, protein, carbs, fat and fibre (protein includes an extra 30 g). The **Profile** page shows these details. Aims are lose weight, lose fat and build muscle (a smaller calorie cut with high
protein), build muscle, gain weight, or stay the same and get fitter. The app suggests one from height and weight.
For the first four they give a target weight and a number of months, and the calories follow from
that, limited to a safe weekly pace. They can skip it, redo it later or edit any number under **Daily targets**.
The answers are saved with their account. The numbers are estimates for adults, not medical advice.

## Google sign-in

Free. Set it up once:

1. Open https://console.developers.google.com/auth/clients and sign in. Create a project if it asks, and
   register the app: any name, your email, and **External** as the audience.
2. Click **Create client** and choose **Web application**.
3. Under **Authorized redirect URIs** add exactly `http://localhost:3000/api/auth/google/callback`
4. Click **Create**. Copy the client ID and the client secret now, because Google shows the secret only once.
5. Copy `.env.example` to a new file named `.env.local`, paste both values in, and restart the app.

The app asks Google only for your ID and email address, and uses the email just to suggest a username.

Google does not allow Wi-Fi addresses such as `http://192.168.1.5:3000`, so use the hosted site on phones.

## Hosting it online

The free route is Vercel for the app and Turso for the database, because Vercel does not keep local files.
Vercel's free plan is meant for personal use.

1. Create a database at https://turso.tech. Put its URL and token in a file named `.env.turso.local`:
   ```
   TURSO_DATABASE_URL=libsql://...
   TURSO_AUTH_TOKEN=...
   ```
2. To bring your existing accounts and logs along, run `npm run copy-online` before anyone uses the new site.
3. Import the GitHub repository at https://vercel.com/new and set these environment variables:
   `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. In your Google client, add `https://YOUR-SITE.vercel.app/api/auth/google/callback` as another redirect URI.

The app on your computer keeps using its own file, so the two do not share new entries.
Anyone with a Google account who has the address can start their own food log there.

## Using it on your phone

Stop the dev server, run `npm run build` and then `npm start -- -H 0.0.0.0`, and open `http://YOUR-COMPUTER-IP:3000` on a phone on the same Wi-Fi.
Phones only allow camera barcode scanning on secure pages, so on the phone type the barcode number instead.
Nothing is shared outside your network. Others on that Wi-Fi can open the address and create an account, but
cannot see your log. Passwords travel over plain http, so only do this on a network you trust.

## Run it faster, without the dev server

```
npm run build
npm start
```

## Where things are

- `src/lib/foods.ts` the built-in food list. Add a row to add a food.
- `src/lib/db.ts` the SQLite tables and queries.
- `src/app/actions.ts` saving and deleting (server actions).
- `src/lib/auth.ts` passwords and login sessions. `src/app/auth-actions.ts` log in, sign up, log out.
- `src/lib/google.ts` Google sign-in.
- `src/lib/plan.ts` how suggested targets are worked out.
- `src/lib/health.ts` workouts, water goal, streak and food ideas. `src/app/health-actions.ts` saves them.
- `src/lib/off.ts` Open Food Facts lookups.
- `src/app/log`, `src/app/trends` the two pages.

Nutrition values are typical estimates per serving. Home cooking varies, so treat totals as a close guide.
