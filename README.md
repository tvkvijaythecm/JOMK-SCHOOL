# Jomkumpul School

Interactive school canteen mockup with a parent wallet, student QR cards, and merchant checkout.

## Run locally

Use Node.js 24 with npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Run `npm run build` to create the static production bundle.

## Try the complete flow

1. On the sign-in screen, choose **Parents** under **Login as** and select **Continue**. Register a parent on the first visit, then select **Continue** again to enter the portal.
2. Select **Buy points**, enter 10 points, generate the RM10 QR, and select **Simulate payment**. The parent wallet receives 10 points.
3. Select **Add child**, enter the student’s school details, and upload a sample photo. Use **Print** or **Download** (PNG or PDF) below the QR, then allocate points to that card.
4. Open **Menu → Switch account**, then choose **Merchant** in the same browser. Register the company and upload a sample SSM document if prompted, then select **Continue**. In Checkout, select **Scan** to use the camera or **Upload** to choose the downloaded QR image. To enter the card code manually, type it and select **QR Code**.
5. Choose **Food**, **Drinks**, or **Snacks**, enter the price on the keypad, and press **Enter** to add it to the order. Review the total and complete the purchase. **Sales records** shows the items and prices, student, class, school, parent name, and phone number. Return to the parent portal to see the updated child balance and activity.

Choose **Jomkumpul** on the login screen to review the demo account, student cards, pending payments, transaction history, and sales. Jomkumpul uses the demo role selector.

Parents see a low-points alert when the parent wallet drops below 49 points.

The payment QR is for simulation. The mockup stores one family and its checkout history in the current browser. Parent registration starts an empty family account on a fresh browser. Existing demo wallet and sales data are carried forward when registering an older workspace. The three portals share browser storage. Camera scanning requires a secure browser context and camera permission. Use sample details and photos.

## Portal registration

Parents and Merchant register in the browser before they can enter their portals. During the demo, sign-in uses the role picker. A merchant must attach an SSM registration in PDF or JPEG strictly under 5 MB. In **Jomkumpul → Accounts**, the Merchant workspace shows the submitted file and a download button.

Registration and the SSM file stay in the current browser. Use sample documents to test the demo.

## Canteen menu

Open **Merchant → Settings** to enable the food menu and add, edit, or remove items by category, with prices in RM. At checkout, expand **Food menu** and tap a saved item once per serving. The keypad works with the menu on or off. Sales records retain the items and prices charged on each purchase.

## Sales reports and parent search

In **Merchant → Sales records**, select a Malaysia date to see the day's orders and total. **Download PDF** generates the report when clicked. **View** on any sales row opens its receipt with the student, parent contact, and recorded line items. **View daily sales** in Settlements opens the corresponding date.

In **Jomkumpul → Dashboard** or **Accounts**, use **Find a parent** and search by name or phone number to show the matching account and its child QR cards.

## Daily sales settlements

In **Merchant → Settlements**, review a day’s completed sales and submit the points to Jomkumpul. Each submission starts as **Pending**. **Jomkumpul → Settlements** can keep it pending, approve it, or reject it, with an optional note. Both portals show the same decision in Submission history.

Sales already pending or approved are excluded from new submissions. Rejected sales can be submitted again. Sales are grouped by Malaysia date, and approval records the decision in the demo.

## Portal communication

Open **Messages** in Jomkumpul, Parents, or Merchant and choose another portal. Use **Send message** for a conversation or **Send notification** to highlight an announcement. The recipient can open the same conversation to reply. The unread badge clears for that conversation when they read it.

The demo stores conversations in the browser. Use **Switch account** to try both sides in one tab, or open the same site in two tabs and choose different roles to see messages and unread counts update. This setup supports in-app messages and notifications within the same browser profile.

## Daily spending limits

In **Parents → My children**, use **Daily limit** on a child’s card. Leave the amount blank for no limit or enter 0 to pause paid purchases. Checkout counts completed sales for that child and blocks purchases above the remaining allowance. Usage starts over at midnight Malaysia time. Allocating points or replacing a QR keeps the child’s daily limit and spending history.

## Lost QR replacement

In **Parents → My children → QR Lost/Replacement**, select the child, turn on the kill switch and select **Replace QR**. The new code is ready immediately. The old QR stops working, including at a checkout where it was already scanned. The child keeps their account, points and purchase history.

Parents can print or download the new QR. Jomkumpul can view replacement history in **Accounts**.

## Help chat

Parents and Merchant can open **Help chat** and choose a suggested question or type their own. The mockup replies using built-in answers about QR cards, points, checkout, and messages. Use **Open Messages** for other questions.

## School suggestions

In **Add child**, choose **Use my location** to see mapped schools within 15 km. The browser asks for permission. Typing in the School field filters the suggestions, with the nearest matches first. Parents can also enter a school name manually.

The picker uses [OpenStreetMap](https://www.openstreetmap.org/copyright) via Overpass. Only a rounded map location is sent to the service. Distance sorting uses the exact coordinates in the browser. Availability depends on the public service and local map coverage. Location access requires HTTPS or localhost.

## Official branding

The responsive Campus interface uses Bootstrap 5 with vanilla JavaScript. The sign-in page and portal home pages share the supplied Campus wordmark and illustration. See [the artwork files](src/brand/README.md).

Open **Menu** to reach every page for the current portal, change the language or appearance, or choose a highlight color. **Add to Home Screen** offers installation on supported browsers. After an online load, the production build caches the app interface for offline access. Features that look up information online still require a connection.
