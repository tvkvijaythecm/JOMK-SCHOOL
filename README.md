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

1. Select **Register parent**, or explore the preloaded family on the parent dashboard.
2. Select **Buy points**, enter 10 points, generate the RM10 QR, and select **Simulate payment**. The parent wallet receives 10 points.
3. Select **Add child**, enter the student’s school details, and upload a sample photo. Download the static QR and allocate points to that card.
4. Switch to **Merchant** in the same browser. Upload the downloaded QR image, scan with a permitted camera, or enter the card code shown below the QR.
5. Enter food quantities and complete the purchase. **Sales records** shows the food and prices, student, class, school, parent name, and phone number. Return to the parent portal to see the updated child balance and activity.

The payment QR is for simulation. The mockup stores one family and its checkout history in the current browser. Registration starts a fresh demo, and the two portals share browser storage. Camera scanning requires a secure browser context and camera permission. Use sample details and photos.
