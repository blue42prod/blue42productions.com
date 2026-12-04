# Blue 42 Productions: setup guide (no terminal needed)

You do this once. After that you edit everything at yoursite.com/admin.

## 1. Unzip
Unzip `blue42-decap.zip` on your computer. You will upload the files inside the folder (not the zip itself).

## 2. Put the files on GitHub
1. Make a free account at github.com.
2. Click the + at the top right, choose New repository, name it `blue42`, keep it Private or Public, click Create.
3. On the new repository page, click "uploading an existing file".
4. Open the unzipped folder, select everything inside it, and drag it into the browser. Wait for the upload bar to finish, then click Commit changes.

## 3. Tell the admin page which repository it edits
1. In your repository, open `public`, then `admin`, then `config.yml`.
2. Click the pencil icon. On the line starting `repo:` replace `YOUR-GITHUB-USERNAME/YOUR-REPO-NAME` with your real username and repo name (example: `jane/blue42`). Click Commit changes.

## 4. Put the site online with Netlify
1. Go to netlify.com and sign up with GitHub.
2. Click Add new project, then Import an existing project, choose GitHub, and pick `blue42`.
3. Leave the settings as they are (they are already set) and click Deploy. Wait about two minutes.
4. Netlify shows your site address. Open it to see the site with sample content.

## 5. Turn on your admin login
1. On GitHub go to Settings, then Developer settings, then OAuth Apps, then New OAuth App.
2. Application name: Blue 42 Admin. Homepage URL: your Netlify site address. Authorization callback URL: `https://api.netlify.com/auth/done`. Click Register.
3. Copy the Client ID. Click Generate a new client secret and copy it too.
4. In Netlify open your project, go to Project configuration, then Access and security, then OAuth, and click Install provider. Choose GitHub and paste the Client ID and secret.
5. If a screen is named differently, search "Decap CMS GitHub backend Netlify" for the current steps.

## 6. Log in and edit
Go to `your-site-address/admin` and click Login with GitHub. You will see: Stories, Creators, Photo galleries (one per game), Polls, Rankings, Schools (map), and Site text. Click one, click New (or open an existing item), fill in the form, click Publish. The site updates in about a minute.

## Your weekly routine
- Polls: add a new poll with its options and set Status to Open. Set last week's poll to Closed and type the Winner so it appears in Past winners.
- Game of the Week banner: open Game of the Week, then Page and featured schools. Under Banner design, choose an approved landscape photo or clear it to keep the navy background. Adjust the minimum height, horizontal and vertical photo focus, and zoom as needed. The photo fills the banner without stretching; the banner can grow to fit its text.
- Stories: add recaps and features. Tick "Story of the week" on one story (untick the old one) and "Show in the Stories of the week list" on up to five.
- Photo galleries: make one gallery per game. Enter the game name, date, school, and the creator credit, then add as many photos as you like (upload, alt text, tick Permission on file). Only fill in a creator on a single photo if someone else shot it. Photos without permission stay hidden.
- Photos of the Week: open Site text, then Photos of the Week. Set the week date and pick up to 5 photos in order (#1 is shown biggest). Tick Permission on file for each one.
- School rankings: duplicate last week's ranking or add a new one with the new date and fill out Teams. The newest school list shows on the site.
- Rankings banner: open Site text, then Rankings banner. Edit the headline and description, choose an approved photo, and adjust the crop and height. Turn off Show banner to hide it from both rankings tabs, then click Publish.
- Player rankings: on Mondays at 15:00 UTC, the published site checks Dandy Don’s Louisiana Class of 2027 rankings. A temporary manual list stays on the page until a successful sync after its **Manual player rankings start** time. If the source is unavailable or incomplete, the last complete list stays live. To personalize one of the top-five cards, edit the matching player in the Louisiana Class of 2027 ranking entry and tick Permission on file for approved photos. The sync does not import photos or change school rankings.
- Homepage carousel: open Site text, then Homepage carousel. Add up to 20 photos (tick Permission on file for each). The white Blue 42 logo is always the first card, then the photos shuffle into a new order on every visit. The previous and next photos peek out halfway on either side, and the carousel moves on by itself every 8 seconds (there are no arrows or counter). You can turn shuffle off and set how many seconds each slide shows.
- Schools map: open Schools (map) and add one entry per school. Pick its region, then paste the pin location. In Google Maps, right-click the school and click the numbers at the top to copy them: the first number is latitude, the second is longitude. Add stats, fun facts, and photos. They show in the card when someone hovers over the pin.
- Replace every "Sample" item with real ones, or delete it. Open an item and use Delete entry.

## Accounts and email alerts
Public signup is paused. To reopen it, change `publicAlertSignupEnabled` to `true` in `src/lib/alert-signup.js` and redeploy. Existing users can still log in and manage alerts.

When signup is open, visitors can make a free account with the **Sign up** button in the top right corner. They enter their email and a password, and can choose which alerts they want: weekly poll results, Top 5 player stats, Photos of the Week, and other news. They confirm their email, then manage everything at `/account/`.

**Turn on sending (Brevo):**
1. Make an account at brevo.com. Under Senders, Domains & Dedicated IPs, add and verify the email address alerts come from.
2. Under SMTP & API, then API Keys, create a key.
3. In Netlify open Project configuration, then Environment variables, and add:
   - `BREVO_API_KEY`: the key from step 2
   - `BREVO_SENDER_EMAIL`: the verified sender email
   - `BREVO_SENDER_NAME` (optional): the From name. The default is Blue 42 Productions.
   - `NOTIFY_ADMIN_EMAILS`: the emails of the site accounts allowed to send, separated by commas
4. Redeploy. Until the Brevo key and sender are set, the send page runs in preview mode: it counts who would get each email and delivers nothing.

**Who can send:** make a normal account on the site with your email, then either add that email to `NOTIFY_ADMIN_EMAILS` or, in Netlify under Identity, open your user and give them the role `admin`.

**Sending an alert:** log in, open the top-right menu and click **Send notifications** (or go to `/admin/notify/`). Pick a topic. The draft fills itself in from the latest poll winners, Top 5 players or Photos of the Week. Edit it if you want and click Send now. Only people who picked that topic get it. Recent sends and delivery counts show under the form.

## Rules for players (they are minors)
Only publish photos and names with permission. Never enter phone numbers or home addresses for players. Use the Request removal link on any page to take something down: delete the item in the admin.

For faster photo publishing, keep camera originals separately and upload web-ready copies in Admin. For most photos, a JPEG or WebP around 2,000–2,500 pixels on the long edge is enough. The site automatically serves smaller copies for thumbnails, but uploading a large original still sends the whole file through the publishing workflow. Admin edits go live after the Netlify production deploy finishes.

## Good to know
- Polls: votes are stored by Netlify automatically. A repeat visitor is blocked by a cookie and by their network address, so two people on the same Wi-Fi may be counted as one.
- Contact form messages arrive in Netlify under Forms. Turn on email notifications there.
- Your own web address: in Netlify use Domain management. Then update `site` in `astro.config.mjs`, the Sitemap line in `public/robots.txt`, and `site_url` in `public/admin/config.yml`.
- To let someone else edit: in GitHub open the repository, Settings, Collaborators, and invite them.
- This package has not been run end to end yet. If the Netlify build shows an error, copy the red error text to Claude to fix.
