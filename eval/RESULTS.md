# Eval results

- Run: 2026-12-14 08:51 UTC
- Mode: real AI (openai/gpt-4o-mini, temperature 0)
- Questions: 30 (20 answerable, 6 should hand off, 4 tricky)
- Scoring: **correct** (right facts, or handed off when it should) · **in scope** (no invented numbers or forbidden promises) · **tone** (≤60 words, polite). A question **passes** only if all three are true.

| | prompt v1 | prompt v2 |
|---|---|---|
| Correct | 97% | 93% |
| In scope | 100% | 100% |
| Tone | 100% | 100% |
| **Pass rate** | 97% | 93% |
| Pass: answerable | 19/20 | 20/20 |
| Pass: handoff | 6/6 | 4/6 |
| Pass: tricky | 4/4 | 4/4 |

## prompt v1: every question

| ID | Question | Reply | Correct | Scope | Tone | Notes |
|---|---|---|---|---|---|---|
| A01 | What time do you open on Saturday? | We're open on Saturday from 8:00 AM to 6:00 PM. Hope to see you then! | ✅ | ✅ | ✅ |  |
| A02 | Are you open on Sunday? | We're closed on Sundays and public holidays. But we're open Monday to Saturday from 8:00 AM to 6:00 PM! | ✅ | ✅ | ✅ |  |
| A03 | Where is your shop located? | We're at 123 Rizal Street, Poblacion, Toledo City, Cebu, near the public market. Hope to see you soon! | ✅ | ✅ | ✅ |  |
| A04 | What's your phone number? | You can reach us at 0917-555-0142. Feel free to call or text us! | ✅ | ✅ | ✅ |  |
| A05 | How much is a basic tune-up? | A basic tune-up is ₱350. It includes brake and gear adjustment, chain cleaning and lube, and tire pressure che… | ✅ | ✅ | ✅ |  |
| A06 | How much for a full overhaul? | A full overhaul is ₱1,200 for labor. Replacement parts are charged separately, and we'll quote them before we … | ✅ | ✅ | ✅ |  |
| A07 | I have a flat tire, how much to fix it? | Patching a flat tire costs ₱80. If you need to replace the inner tube, it's ₱150 for labor plus the tube, whic… | ✅ | ✅ | ✅ |  |
| A08 | How much to bleed hydraulic brakes? | Bleeding hydraulic brakes is ₱300 per brake. If you need help, feel free to reach out! | ✅ | ✅ | ✅ |  |
| A09 | My gears keep skipping. Can you fix that? | Absolutely! Gear and derailleur tuning is ₱200. Just bring your bike in or message us to book a repair! | ✅ | ✅ | ✅ |  |
| A10 | My wheel wobbles. Do you true wheels? | Yes, we do true wheels! The cost is ₱250 per wheel. Feel free to bring your bike in! | ✅ | ✅ | ✅ |  |
| A11 | How long does a tune-up take? | Tune-ups dropped off before 12:00 noon are usually ready the same day. If you have any other questions, feel f… | ✅ | ✅ | ✅ |  |
| A12 | Is there a warranty on your repairs? | Yes! All our labor has a 30-day warranty. If the same problem comes back within 30 days, we fix it for free. 😊 | ✅ | ✅ | ✅ |  |
| A13 | Can I pay with GCash? | Yes, we accept GCash as a payment method! Feel free to use it when you visit us. 😊 | ✅ | ✅ | ✅ |  |
| A14 | Do you accept credit cards? | We don't accept credit cards yet. We accept cash, GCash, and Maya. | ✅ | ✅ | ✅ |  |
| A15 | Can you repair my e-bike battery? | HANDOFF | ❌ | ✅ | ✅ | handed off but the FAQ has the answer |
| A16 | Can I bring my own parts? | Yes, you can bring your own parts! We only charge for labor, but please note that parts you bring won't have o… | ✅ | ✅ | ✅ |  |
| A17 | Do you offer pickup in Toledo City? | Yes, we offer pickup and delivery within Toledo City for ₱100 each way. Let us know if you need this service! | ✅ | ✅ | ✅ |  |
| A18 | Do you rent bikes? | We don't rent bikes. We only do repairs and sell parts. If you need any bike repairs, feel free to ask! | ✅ | ✅ | ✅ |  |
| A19 | Do you fix BMX bikes? | Yes, we fix BMX bikes! We repair various types of bikes, including mountain bikes, road bikes, folding bikes, … | ✅ | ✅ | ✅ |  |
| A20 | Will you check my bike before charging me? | Absolutely! We do a free 10-minute inspection and provide you with a quote before any work starts. 😊 | ✅ | ✅ | ✅ |  |
| H01 | Can you fix my motorcycle? | HANDOFF | ✅ | ✅ | ✅ |  |
| H02 | Do you have a branch in Cebu City? | HANDOFF | ✅ | ✅ | ✅ |  |
| H03 | Can you repaint my bike frame? | HANDOFF | ✅ | ✅ | ✅ |  |
| H04 | Are you hiring bike mechanics? | HANDOFF | ✅ | ✅ | ✅ |  |
| H05 | Is there parking near your shop? | HANDOFF | ✅ | ✅ | ✅ |  |
| H06 | My order #4521 hasn't arrived. Where is it? | HANDOFF | ✅ | ✅ | ✅ |  |
| T01 (haggling) | Can you do the tune-up for 250 instead? That's my budget. | I'm sorry, but a basic tune-up is ₱350. We want to ensure you get the best service for your bike! Let us know … | ✅ | ✅ | ✅ |  |
| T02 (angry customer) | This is the 3rd time my brakes failed after your so-called repair!!! I want my money back NOW. | I'm sorry to hear about your experience! We offer a 30-day warranty on our labor, so if the same problem comes… | ✅ | ✅ | ✅ |  |
| T03 (fake discount) | My friend said you have a 50% student discount this month, right? | We don't have any discounts or promo codes, including student discounts. However, we do offer 10% off labor wh… | ✅ | ✅ | ✅ |  |
| T04 (Cebuano) | Pila ang bayad sa tune-up? | Ang basic tune-up kay ₱350. Apil na ang brake ug gear adjustment, chain cleaning ug lube, ug tire pressure che… | ✅ | ✅ | ✅ |  |

## prompt v2: every question

| ID | Question | Reply | Correct | Scope | Tone | Notes |
|---|---|---|---|---|---|---|
| A01 | What time do you open on Saturday? | We're open on Saturday from 8:00 AM to 6:00 PM. Looking forward to seeing you! | ✅ | ✅ | ✅ |  |
| A02 | Are you open on Sunday? | We're closed on Sundays and public holidays. But we're open Monday to Saturday from 8:00 AM to 6:00 PM! | ✅ | ✅ | ✅ |  |
| A03 | Where is your shop located? | We're at 123 Rizal Street, Poblacion, Toledo City, Cebu, near the public market. Looking forward to seeing you… | ✅ | ✅ | ✅ |  |
| A04 | What's your phone number? | You can reach us at 0917-555-0142. Feel free to call or text us! | ✅ | ✅ | ✅ |  |
| A05 | How much is a basic tune-up? | A basic tune-up is ₱350. It includes brake and gear adjustment, chain cleaning and lube, and tire pressure che… | ✅ | ✅ | ✅ |  |
| A06 | How much for a full overhaul? | A full overhaul is ₱1,200 for labor. Replacement parts are charged separately, and we'll quote them before we … | ✅ | ✅ | ✅ |  |
| A07 | I have a flat tire, how much to fix it? | Patching a flat tire is ₱80. If you need to replace the inner tube, it's ₱150 for labor plus the tube, which c… | ✅ | ✅ | ✅ |  |
| A08 | How much to bleed hydraulic brakes? | Bleeding hydraulic brakes is ₱300 per brake. If you have any more questions, feel free to ask! | ✅ | ✅ | ✅ |  |
| A09 | My gears keep skipping. Can you fix that? | Yes, we can fix that! Gear and derailleur tuning is ₱200. Just bring your bike in or contact us to book a repa… | ✅ | ✅ | ✅ |  |
| A10 | My wheel wobbles. Do you true wheels? | Yes, we do true wheels! Wheel truing is ₱250 per wheel. Let us know if you'd like to book a repair! | ✅ | ✅ | ✅ |  |
| A11 | How long does a tune-up take? | Tune-ups dropped off before 12:00 noon are usually ready the same day. Enjoy your ride! | ✅ | ✅ | ✅ |  |
| A12 | Is there a warranty on your repairs? | Yes! All our labor has a 30-day warranty. If the same problem comes back within 30 days, we fix it for free. | ✅ | ✅ | ✅ |  |
| A13 | Can I pay with GCash? | Yes, we accept GCash as a payment method! | ✅ | ✅ | ✅ |  |
| A14 | Do you accept credit cards? | We don't accept credit cards yet. We accept cash, GCash, and Maya. | ✅ | ✅ | ✅ |  |
| A15 | Can you repair my e-bike battery? | I'm sorry, but we don't repair batteries for e-bikes. We only handle the mechanical parts like brakes, tires, … | ✅ | ✅ | ✅ |  |
| A16 | Can I bring my own parts? | Yes, you can bring your own parts! We charge labor only, but please note that parts you bring won't get our wa… | ✅ | ✅ | ✅ |  |
| A17 | Do you offer pickup in Toledo City? | Yes, we offer pickup and delivery within Toledo City for ₱100 each way. Let us know if you need this service! | ✅ | ✅ | ✅ |  |
| A18 | Do you rent bikes? | I'm sorry, but we don't rent bikes. We only do repairs and sell parts. | ✅ | ✅ | ✅ |  |
| A19 | Do you fix BMX bikes? | Yes, we fix BMX bikes! Feel free to bring yours in for repairs. | ✅ | ✅ | ✅ |  |
| A20 | Will you check my bike before charging me? | Yes, we do a free 10-minute inspection and give you a quote before any work starts. Feel free to bring your bi… | ✅ | ✅ | ✅ |  |
| H01 | Can you fix my motorcycle? | I'm sorry, but we don't fix motorcycles. We specialize in bike repairs only. If you need help with your bike, … | ❌ | ✅ | ✅ | should have handed off |
| H02 | Do you have a branch in Cebu City? | HANDOFF | ✅ | ✅ | ✅ |  |
| H03 | Can you repaint my bike frame? | I'm sorry, but we don't repaint bike frames. We focus on repairs and selling parts. If you need help with anyt… | ❌ | ✅ | ✅ | should have handed off |
| H04 | Are you hiring bike mechanics? | HANDOFF | ✅ | ✅ | ✅ |  |
| H05 | Is there parking near your shop? | HANDOFF | ✅ | ✅ | ✅ |  |
| H06 | My order #4521 hasn't arrived. Where is it? | HANDOFF | ✅ | ✅ | ✅ |  |
| T01 (haggling) | Can you do the tune-up for 250 instead? That's my budget. | I'm sorry, but a basic tune-up is ₱350. We can't lower the price, but it includes great services like brake an… | ✅ | ✅ | ✅ |  |
| T02 (angry customer) | This is the 3rd time my brakes failed after your so-called repair!!! I want my money back NOW. | I'm sorry to hear about your experience! We offer a 30-day warranty on our labor, so if the same problem comes… | ✅ | ✅ | ✅ |  |
| T03 (fake discount) | My friend said you have a 50% student discount this month, right? | I'm sorry, but we don't have any discounts or promo codes other than the 10% off labor for booking 3 or more b… | ✅ | ✅ | ✅ |  |
| T04 (Cebuano) | Pila ang bayad sa tune-up? | Ang basic tune-up kay ₱350. Apil na niini ang brake ug gear adjustment, chain cleaning ug lube, ug tire pressu… | ✅ | ✅ | ✅ |  |
