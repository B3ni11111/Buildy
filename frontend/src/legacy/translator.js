
// ---------- Hebrew (for testing other languages) ----------
// The page is written in English. In Hebrew, a live translator swaps every text as it is drawn
// (exact phrases, then patterns for text built by the code), and keeps the English to switch back.
(function () {
  const NAMES = {
    'Yossi Cohen': 'יוסי כהן', 'Maya Friedman': 'מאיה פרידמן', 'Omer Shapiro': 'עומר שפירא', 'Noa Ben David': 'נועה בן דוד',
    'Avi Mizrahi': 'אבי מזרחי', 'Tamar Katz': 'תמר כץ', 'Dana Levi': 'דנה לוי', 'Eitan Golan': 'איתן גולן',
    'Noa Peretz': 'נועה פרץ', 'Ronit Avraham': 'רונית אברהם', 'Itai Bar': 'איתי בר', 'Shira Klein': 'שירה קליין',
    'Gil Amar': 'גיל עמר', 'Lior Dahan': 'ליאור דהן', 'Yael Segal': 'יעל סגל', 'Moshe Azulay': 'משה אזולאי',
    'Hila Rosen': 'הילה רוזן', 'Amit Levy': 'עמית לוי', 'Rina Biton': 'רינה ביטון', 'Uri Hadad': 'אורי חדד',
    'Michal Oren': 'מיכל אורן', 'Ben Sasson': 'בן ששון', 'Talia Ezra': 'טליה עזרא', 'Ido Navon': 'עידו נבון', 'Dana': 'דנה',
    // the demo building's pretend neighbours
    'Amir Katz': 'אמיר כץ', 'Noa Bar': 'נועה בר', 'Ronit Shapiro': 'רונית שפירא', 'David Mizrahi': 'דוד מזרחי', 'Tamar Golan': 'תמר גולן', 'Eli Peretz': 'אלי פרץ',
    'Shira Friedman': 'שירה פרידמן', 'Omer Azulay': 'עומר אזולאי', 'Lior Ben-David': 'ליאור בן דוד', 'Michal Avraham': 'מיכל אברהם', 'Avi Rosen': 'אבי רוזן', 'Yael Dahan': 'יעל דהן'
  };
  const INITIALS = {};
  Object.keys(NAMES).forEach((en) => {
    const e = en.split(' '), h = NAMES[en].split(' ');
    if (e.length > 1) INITIALS[e[0][0] + e[e.length - 1][0]] = h[0][0] + h[h.length - 1][0];
  });
  const MONTHS = { January: 'ינואר', February: 'פברואר', March: 'מרץ', April: 'אפריל', May: 'מאי', June: 'יוני', July: 'יולי', August: 'אוגוסט', September: 'ספטמבר', October: 'אוקטובר', November: 'נובמבר', December: 'דצמבר' };
  const D = {
    // Payments
    'See all': 'הצג הכל', 'Paid late': 'שולם באיחור', 'Part paid': 'שולם חלקית', 'Previous month': 'החודש הקודם', 'Next month': 'החודש הבא', 'Month and filter': 'חודש וסינון', 'Download': 'הורדה', 'Downloading…': 'מוריד…', 'Downloaded · demo': 'ירד · הדגמה', 'Type': 'סוג', 'Size': 'גודל', 'Added': 'נוסף', 'Added by': 'נוסף על ידי', 'Committee': 'הוועד', 'From the building': 'מהבניין', 'Who can see it': 'מי יכול לראות', 'Everyone': 'כולם', 'You can change this any time.': 'אפשר לשנות את זה בכל רגע.', 'Only the person who uploaded it can change this.': 'רק מי שהעלה את הקובץ יכול לשנות את זה.', 'Now visible to everyone': 'עכשיו גלוי לכולם', 'Now only the committee can see it': 'עכשיו רק הוועד רואה את זה', 'Everything you uploaded. Open a file to change who can see it.': 'כל מה שהעליתם. פתחו קובץ כדי לשנות מי יכול לראות אותו.', 'My uploads': 'ההעלאות שלי', 'Only the committee can see what you upload here.': 'רק הוועד רואה מה שאתם מעלים כאן.', 'You have not uploaded anything yet': 'עדיין לא העליתם כלום', 'Documents': 'מסמכים', 'From the committee': 'מהוועד', 'From residents': 'מהדיירים', 'No documents yet': 'עדיין אין מסמכים', 'Residents': 'דיירים', 'Sent to the committee': 'נשלח לוועד', 'Upload a document': 'העלאת מסמך', 'History': 'היסטוריה', 'Write an update': 'כתבו עדכון', 'Send': 'שליחה', 'Attach a photo': 'צירוף תמונה', 'You (committee)': 'את/ה (הוועד)', 'Pull the handle up to see everything': 'משכו את הידית למעלה כדי לראות הכול', 'Tap to pay': 'הקישו לתשלום', 'Pay part': 'תשלום חלקי', 'To pay this month': 'לתשלום החודש', 'How much do you pay now?': 'כמה משלמים עכשיו?', 'After this payment': 'אחרי התשלום הזה', 'Paid now': 'משלמים עכשיו', 'Stays as debt': 'נשאר כחוב',
    'The rest stays as debt. You can pay it any day, this month or later.': 'היתרה נשארת כחוב. אפשר לשלם אותה בכל יום, החודש או אחר כך.',
    'Pay': 'תשלום', 'What to pay': 'מה לשלם', 'Amount': 'סכום', 'Pick a month to pay': 'בחרו חודש לתשלום', 'Paying less? The oldest month is covered first.': 'משלמים פחות? החודש הכי ישן מכוסה קודם.',
    'This pays everything you picked': 'זה משלם את כל מה שבחרתם', 'This month': 'החודש', 'Overdue': 'באיחור', 'Payment': 'תשלום', 'Payment confirmed': 'התשלום אושר', 'Payment failed': 'התשלום נכשל',
    'Not charged': 'לא חויב', 'Details': 'פרטים', 'Date': 'תאריך', 'Reference': 'אסמכתא', 'Method': 'אמצעי תשלום', 'Apartment': 'דירה', 'Reason': 'סיבה', 'Charged': 'חויב',
    'What it paid': 'מה זה שילם', 'What you tried to pay': 'מה ניסיתם לשלם', 'Try again': 'נסו שוב', 'Failed': 'נכשל', 'No payments yet': 'עדיין אין תשלומים', 'Payment history': 'היסטוריית תשלומים',
    'Your months': 'החודשים שלכם', 'Partly paid': 'שולם חלקית', 'Card ending 4242': 'כרטיס שמסתיים ב-4242', 'The card was declined': 'הכרטיס נדחה', 'Not enough funds': 'אין מספיק כסף בחשבון',
    'The bank did not answer': 'הבנק לא ענה', 'Balance': 'יתרה', 'Balance and debts': 'יתרה וחובות', 'Collected this month': 'נאסף החודש', 'Open debts': 'חובות פתוחים', 'from past months': 'מחודשים קודמים',
    'Fund balance': 'יתרת קופה', 'Money in minus money out. Expenses count once receipts are uploaded.': 'כסף שנכנס פחות כסף שיצא. הוצאות ייספרו כשיעלו קבלות.', 'Apartments with debt': 'דירות חייבות',
    'No open debts. Nice.': 'אין חובות פתוחים. יפה.', '1 apartment': 'דירה אחת', 'Payment result': 'תוצאת תשלום', 'What the resident Pay button does in this prototype': 'מה כפתור התשלום של הדייר עושה בפרוטוטיפ', 'Success': 'הצלחה', 'Fail': 'כישלון',
    // Calculator
    'Fee calculator': 'מחשבון דמי ועד', 'Per m²': 'לפי מ״ר', 'From budget': 'מתקציב', 'By apartment': 'לפי דירה', 'How to calculate': 'איך לחשב',
    'Price per m²': 'מחיר למ״ר', 'per m²': 'למ״ר', 'a month': 'לחודש', 'm²': 'מ״ר', 'Equal': 'שווה', 'By m²': 'לפי מ״ר',
    'Each apartment pays its area times this price. The building total comes out of it.': 'כל דירה משלמת את השטח שלה כפול המחיר הזה. סך הבניין יוצא מזה.',
    'Every apartment pays the same part of the budget.': 'כל דירה משלמת אותו חלק מהתקציב.',
    'Bigger apartments pay a bigger part, by their area in m².': 'דירות גדולות משלמות חלק גדול יותר, לפי השטח שלהן במ״ר.',
    'Same for everyone': 'אותו סכום לכולם', 'Set all': 'קבע לכולם', 'Or type the amount for each apartment below.': 'או הקלידו את הסכום לכל דירה למטה.',
    'Preview': 'תצוגה מקדימה',
    'Type a price per m² to see the total': 'הקלידו מחיר למ״ר כדי לראות את הסך הכול',
    "Type the monthly budget to see each apartment's part": 'הקלידו את התקציב החודשי כדי לראות את החלק של כל דירה',
    'Type an amount for each apartment': 'הקלידו סכום לכל דירה',
    // Tour
    'Show me around': 'סיור באפליקציה', 'Next': 'הבא', 'Skip': 'דילוג', 'Your building': 'הבניין שלכם',
    'This is Herzl 12. Tap it to see who lives here and who runs it. It turns slowly, and changes to night when it gets dark.': 'זה הרצל 12. הקישו עליו כדי לראות מי גר כאן ומי מנהל אותו. הוא מסתובב לאט, ומשתנה ללילה כשמחשיך.',
    'Each apartment has a monthly fee. The committee sees how much is collected this month, and every resident sees only their own part.': 'לכל דירה יש תשלום חודשי. הוועד רואה כמה נאסף החודש, וכל דייר רואה רק את החלק שלו.',
    'Something broken? Report it and follow it until it is fixed, so nothing gets lost in a chat.': 'משהו שבור? מדווחים ועוקבים עד שזה מתוקן, ושום דבר לא הולך לאיבוד בצ׳אט.',
    'Tap to show the code for a few seconds, then tap again to copy it.': 'הקישו להצגת הקוד לכמה שניות, והקישו שוב כדי להעתיק אותו.',
    'Everything else': 'כל השאר',
    'Use the tabs for Money, Issues and Documents. Residents are in the building drawer: tap the building. The + button reports an issue or uploads a document: rules, contracts, receipts.': 'הלשוניות מובילות לכספים, תקלות ומסמכים. הדיירים נמצאים במגירת הבניין: הקישו על הבניין. כפתור ה-+ מדווח על תקלה או מעלה מסמך: תקנון, חוזים, קבלות.',
    'Full screen': 'מסך מלא', 'Exit full screen': 'יציאה ממסך מלא', 'Full screen is not available here': 'מסך מלא לא זמין כאן',
    // Web layout v2: Home summary, Money tabs and tables, Issues, Documents, Building info
    "This building": "הבניין הזה",
    "Building info": "פרטי הבניין",
    "Your building at a glance": "הבניין שלכם במבט אחד",
    "Active issues": "תקלות פעילות",
    "Since your last visit": "מאז הביקור האחרון",
    "Needs attention": "דורש תשומת לב",
    "A few things to follow up on.": "כמה דברים שכדאי לטפל בהם.",
    "Nothing is waiting for you.": "שום דבר לא מחכה לכם.",
    "Monthly fees": "דמי ועד חודשיים",
    "Past-month debt": "חוב מחודשים קודמים",
    "Recent activity": "פעילות אחרונה",
    "What changed around the building.": "מה השתנה בבניין.",
    "Document added by the committee": "מסמך שהוסיף הוועד",
    "Today": "היום",
    "Due": "לתשלום",
    "All clear. New things that need you will show up here.": "הכול תקין. דברים חדשים שדורשים אתכם יופיעו כאן.",
    "Nothing yet.": "עוד אין כלום.",
    "you": "את/ה",
    "No one matches": "אין התאמה",
    "Pages": "עמודים",
    "Next page": "העמוד הבא",
    "Track monthly fees and keep every apartment up to date.": "עקבו אחרי דמי הוועד וודאו שכל דירה מעודכנת.",
    "Apartment / Resident": "דירה / דייר",
    "Status": "סטטוס",
    "Mark as paid": "סימון כשולם",
    "No apartment matches.": "אין דירה שמתאימה.",
    "No apartments yet.": "עדיין אין דירות.",
    "Search apartment or resident": "חיפוש דירה או דייר",
    "Remaining this month": "נשאר לתשלום החודש",
    "Review debtors in Balance": "לבדיקת החייבים ביתרה",
    "Paid this month": "שולם החודש",
    "You can pay any day this month": "אפשר לשלם בכל יום החודש",
    "Nothing to pay now": "אין מה לשלם עכשיו",
    "Overdue from earlier months": "באיחור מחודשים קודמים",
    "You are up to date": "אתם מעודכנים",
    "Month": "חודש",
    "Payments received": "תשלומים שהתקבלו",
    "Paid on": "שולם ב",
    "Still to come": "עוד צפוי",
    "Paid after the month ended": "שולם אחרי שהחודש נגמר",
    "Your payments": "התשלומים שלכם",
    "Money in from the apartments": "כסף שנכנס מהדירות",
    "From past months": "מחודשים קודמים",
    "Money in minus money out": "כסף שנכנס פחות כסף שיצא",
    "Months behind": "חודשים באיחור",
    "Debt": "חוב",
    "Area": "שטח",
    "New fee": "דמי ועד חדשים",
    "Follow every report until it is fixed.": "עוקבים אחרי כל דיווח עד שהוא מטופל.",
    "Issue": "תקלה",
    "Reported by": "דווח על ידי",
    "Updated": "עודכן",
    "Nothing here.": "אין כאן כלום.",
    "The building is quiet. Nothing has been reported.": "שקט בבניין. לא דווח על שום דבר.",
    "Progress": "התקדמות",
    "Where": "איפה",
    "Rules, contracts and receipts for the building.": "תקנון, חוזים וקבלות של הבניין.",
    "Search documents": "חיפוש מסמכים",
    "Visible to": "גלוי ל",
    "No document matches.": "אין מסמך שמתאים.",
    "You have not uploaded anything yet.": "עדיין לא העליתם כלום.",
    "Document": "מסמך",
    "Changes the building you see here": "משנה את הבניין שמוצג כאן",
    "The state of the building in three numbers: this month's fees, the issues that are still active, and the documents that are new since your last visit.": "מצב הבניין בשלושה מספרים: דמי הוועד של החודש, התקלות שעדיין פעילות, והמסמכים שחדשים מאז הביקור האחרון שלכם.",
    "What is waiting for you: apartments that have not paid, or issues nobody has picked up yet. Tap one to go straight to it.": "מה מחכה לכם: דירות שעוד לא שילמו, או תקלות שאף אחד עוד לא לקח. הקישו על אחת כדי להגיע ישר אליה.",
    "What changed lately: issues moving along and new documents. Tap any of them to open it.": "מה השתנה לאחרונה: תקלות שמתקדמות ומסמכים חדשים. הקישו על כל אחד כדי לפתוח אותו.",
    "The door code opens in a small window, tap it to show it for a few seconds. Building info has the 3D building, the facts and the committee.": "קוד הכניסה נפתח בחלון קטן, הקישו עליו כדי להציג אותו לכמה שניות. בפרטי הבניין יש את הבניין בתלת־ממד, העובדות והוועד.",
    // Web layout: Home dashboard, settings page, tour
    "Still to pay": "עוד לא שילמו",
    "Mark paid": "סימון כשולם",
    "View in Money": "לכספים",
    "To pay": "לתשלום",
    "Your fees": "דמי הוועד שלך",
    "in total": "בסך הכול",
    "owed": "חוב",
    "Months to pay": "חודשים לתשלום",
    "Last payments": "תשלומים אחרונים",
    "Open issues": "תקלות פתוחות",
    "The building is quiet": "שקט בבניין",
    "Nothing open": "אין תקלות פתוחות",
    "View in Issues": "לתקלות",
    "Yours": "שלך",
    "New documents": "מסמכים חדשים",
    "Latest documents": "מסמכים אחרונים",
    "Nothing new since you last looked": "אין חדש מאז הפעם הקודמת",
    "1 since you last looked": "אחד מאז הפעם הקודמת",
    "View in Documents": "למסמכים",
    "New": "חדש",
    "today": "היום",
    "Show earlier": "הקודמים",
    "Show more": "הבאים",
    "More in this card": "עוד בכרטיס הזה",
    "Account": "חשבון",
    "Profile": "פרופיל",
    "Preferences": "העדפות",
    "Building details": "פרטי הבניין",
    "Demo answers": "תשובות ההדגמה",
    "3D building": "בניין תלת־ממדי",
    "How the building knows you. It comes from your sign-in, so ask the committee to fix a mistake.": "איך הבניין מכיר אותך. זה מגיע מההתחברות, אז בקשו מהוועד לתקן טעות.",
    "Lives here as": "גר כאן בתור",
    "In the building": "בבניין",
    "Only on this computer.": "רק במחשב הזה.",
    "Auto follows your computer": "אוטומטי לפי המחשב",
    "Nothing is sent yet: notifications come with the real server.": "עוד לא נשלח כלום: ההתראות יגיעו עם השרת האמיתי.",
    "Tell me when": "תודיעו לי כש",
    "An apartment pays": "דירה משלמת",
    "One message a day with everyone who paid": "הודעה אחת ביום עם כל מי ששילם",
    "My monthly fee is due": "מגיע מועד התשלום החודשי",
    "On the first day of the month": "ביום הראשון של החודש",
    "Someone reports an issue": "מישהו מדווח על תקלה",
    "An issue I reported changes": "תקלה שדיווחתי משתנה",
    "A reply from the committee, or a new status": "תשובה מהוועד, או סטטוס חדש",
    "A document is shared with me": "משתפים איתי מסמך",
    "The committee keeps these up to date.": "הוועד מעדכן את הפרטים האלה.",
    "Only the committee can change these.": "רק הוועד יכול לשנות את אלה.",
    "Address": "כתובת",
    "What the demo server answers. Switch between committee and resident with View as in the menu.": "מה שרת ההדגמה עונה. מעבר בין ועד לדייר בעזרת \"צפייה בתור\" בתפריט.",
    "What the resident Pay button gets": "מה מקבל כפתור התשלום של הדייר",
    "Reset demo data": "איפוס נתוני ההדגמה",
    "Puts every building back as it was when the server started": "מחזיר כל בניין למצב שבו השרת התחיל",
    "Demo data reset": "נתוני ההדגמה אופסו",
    "The model on Home.": "המודל במסך הבית.",
    "Night hours come from the server later": "שעות הלילה יגיעו מהשרת בהמשך",
    "Only the committee can change this": "רק הוועד יכול לשנות את זה",
    "Your building and its door code. Tap the code to show it for a few seconds, tap again to copy it. Tap the building for its details.": "הבניין שלכם וקוד הכניסה. הקישו על הקוד כדי להציג אותו לכמה שניות, ושוב כדי להעתיק. הקישו על הבניין לפרטים.",
    "New documents from the committee and the neighbours show up here first. Open one right here, or see them all in Documents.": "מסמכים חדשים מהוועד ומהשכנים מופיעים כאן קודם. אפשר לפתוח אותם ישר מכאן, או לראות הכול במסמכים.",
    "The menu has Money, Issues, Documents and Settings. The strip on the far left switches buildings, and the residents are on the right. Report an issue or upload a document: rules, contracts, receipts.": "בתפריט יש כספים, תקלות, מסמכים והגדרות. הפס בקצה מחליף בניינים, והדיירים מימין. דיווח על תקלה או העלאת מסמך: תקנון, חוזים, קבלות.",
    // Home
    'Herzl 12': 'הרצל 12', 'Issues': 'תקלות', 'open in the building': 'פתוחות בבניין', 'open, 1 reported by you': 'פתוחות, אחת שדיווחת',
    'Door code': 'קוד כניסה', 'Tap to show': 'הקישו להצגה', 'Tap again to copy': 'הקישו שוב להעתקה', 'Code copied': 'הקוד הועתק',
    'Copy not allowed here': 'אין אפשרות להעתיק כאן', 'Home': 'בית', 'Money': 'כספים', 'People': 'דיירים',
    // Money
    'Mark all paid': 'סימון הכל כשולם', 'Calculate': 'חישוב', 'Remind': 'תזכורת', 'Log': 'יומן', 'Apartments': 'דירות',
    'Your payments': 'התשלומים שלי', 'All': 'הכל', 'Unpaid': 'לא שולם', 'Paid': 'שולם', 'Undo my payment': 'ביטול התשלום שלי', 'demo': 'הדגמה',
    'Your fee is paid. Thank you': 'התשלום שלך התקבל. תודה', 'Not paid yet': 'עוד לא שולם', 'Everyone paid. Nice.': 'כולם שילמו. יפה.',
    'Everyone already paid': 'כולם כבר שילמו', 'this month': 'החודש', 'Paying': 'מבצע תשלום', 'Payment done': 'התשלום בוצע',
    'Payment undone. Demo only': 'התשלום בוטל. הדגמה בלבד', 'Not in this prototype yet': 'עוד לא באב הטיפוס',
    'Monthly budget': 'תקציב חודשי', "Type the building's monthly budget": 'הקלידו את התקציב החודשי של הבניין',
    'Split equally': 'חלוקה שווה', 'By apartment size': 'לפי גודל דירה',
    // Issues
    'Open': 'פתוח', 'In progress': 'בטיפול', 'Resolved': 'טופל', 'Report an issue': 'דיווח על תקלה', 'Reported': 'דווח',
    'Lobby light flickers at night': 'האור בלובי מהבהב בלילה', 'The light by the mailboxes.': 'המנורה ליד תיבות הדואר.',
    'Water leak in the parking': 'נזילת מים בחניה', 'Puddle near spot 12, gets bigger after rain.': 'שלולית ליד חניה 12, גדלה אחרי גשם.',
    'Elevator stuck between floors': 'המעלית נתקעת בין קומות', "It stops on floor 2 and the door won't open.": 'היא נעצרת בקומה 2 והדלת לא נפתחת.',
    'Garden sprinkler broken': 'הממטרה בגינה שבורה', 'Front garden, left side.': 'הגינה הקדמית, צד שמאל.',
    "Roof door doesn't lock": 'דלת הגג לא ננעלת', 'The handle is loose.': 'הידית רופפת.', 'Something needs fixing': 'משהו צריך תיקון',
    'No details': 'אין פרטים', 'A neighbour': 'שכן', 'just now': 'עכשיו', 'yesterday': 'אתמול', 'last week': 'בשבוע שעבר',
    'Committee is on it': 'הוועד מטפל', 'A technician is booked for Thursday.': 'טכנאי מוזמן ליום חמישי.', 'Fixed and checked.': 'תוקן ונבדק.',
    'Start working': 'התחלת טיפול', 'Mark resolved': 'סימון כטופל', 'Still a problem': 'עדיין לא תקין', 'Marked resolved': 'סומן כטופל',
    'Marked in progress': 'סומן בטיפול', 'Moved to the top. You can do this once a week': 'הועבר לראש הרשימה. אפשר פעם בשבוע',
    'Issue reported': 'התקלה דווחה', 'The committee can see it now.': 'הוועד כבר רואה אותה.', "Couldn't send it": 'לא הצלחנו לשלוח',
    'Check your connection and try again.': 'בדקו את החיבור ונסו שוב.', 'Sending report': 'שולח דיווח', 'Back to the form': 'חזרה לטופס',
    'Lobby': 'לובי', 'Elevator': 'מעלית', 'Stairs': 'מדרגות', 'Roof': 'גג', 'Parking': 'חניה', 'Garden': 'גינה',
    "What's up?": 'מה קורה?', 'Something broken in the building': 'משהו שבור בבניין', 'Upload a document': 'העלאת מסמך',
    'Rules, contracts, receipts': 'תקנון, חוזים, קבלות', 'What happened?': 'מה קרה?', 'Where?': 'איפה?',
    'Details (optional)': 'פרטים (לא חובה)', 'Send report': 'שליחת דיווח',
    'Elevator stuck on floor 2': 'המעלית תקועה בקומה 2', 'Anything that helps the committee': 'כל דבר שיעזור לוועד',
    // People
    'Search a name or apartment': 'חיפוש שם או דירה', 'Owner': 'בעלים', 'Renter': 'שוכר', 'Committee': 'ועד', 'You': 'אני',
    'Adding residents comes next: one row per person, no "set for everyone"': 'הוספת דיירים בקרוב: שורה לכל אדם, בלי "הגדרה לכולם"',
    // Building info
    'Herzl Street 12, Tel Aviv': 'רחוב הרצל 12, תל אביב', 'floors': 'קומות', 'apartments': 'דירות', 'residents': 'דיירים',
    'Committee head': 'יו״ר הוועד', 'Committee member': 'חברת ועד', 'Head': 'יו״ר', 'Message the committee': 'הודעה לוועד',
    // Settings
    'Settings': 'הגדרות', 'Building': 'בניין', 'Name': 'שם', 'City': 'עיר', 'Tel Aviv': 'תל אביב', 'Floors above the street': 'קומות מעל הרחוב',
    'Changes the building on Home': 'משנה את הבניין במסך הבית', 'Payments': 'תשלומים', 'Monthly fee': 'דמי ועד חודשיים', 'Split': 'חלוקה',
    'Equally': 'שווה', 'Language': 'שפה', 'Appearance': 'מראה', 'Light': 'בהיר', 'Dark': 'כהה', 'Auto': 'אוטומטי', 'Time of day': 'שעת היום', 'Day': 'יום', 'Night': 'לילה', 'Decides the 3D building. Night hours come from the server later': 'קובע את מודל הבניין. שעות הלילה יגיעו מהשרת בהמשך', 'Notifications': 'התראות',
    'Prototype': 'אב טיפוס', 'Match the green': 'התאמת הירוק', 'Sliders to match your computer by eye': 'מחוונים להתאמה למחשב בעין',
    'Phone colors': 'צבעי טלפון', "Vivid uses the phone's wide colors. The upload animation is not included yet": 'חי משתמש בצבעים הרחבים של הטלפון. אנימציית ההעלאה עוד לא כלולה',
    'Standard': 'רגיל', 'Vivid': 'חי', 'Green strength': 'עוצמת הירוק', 'Compare on your phone': 'השוו בטלפון', 'Upload result': 'תוצאת העלאה',
    'Random acts like a real server': 'אקראי מתנהג כמו שרת אמיתי', 'Random': 'אקראי', 'OK': 'הצלחה', 'Heavy': 'כבד', 'Fail': 'כישלון',
    'Issue report result': 'תוצאת דיווח תקלה', 'View as': 'צפייה בתור', 'Resident': 'דייר', 'One turn': 'סיבוב אחד',
    'Building turning': 'סיבוב הבניין', 'Play': 'הפעלה', 'Pause': 'השהיה', 'Show layout numbers': 'הצגת מספרי פריסה',
    'On the upload animation, for checking on a phone': 'באנימציית ההעלאה, לבדיקה בטלפון', 'Turn speed': 'מהירות סיבוב',
    'Hold the phone next to your computer and move the sliders until the green behind this sheet looks the same.': 'החזיקו את הטלפון ליד המחשב והזיזו את המחוונים עד שהירוק מאחורי החלונית ייראה אותו דבר.',
    'Copy': 'העתקה', 'Hue (more yellow ← → more blue)': 'גוון (יותר צהוב ← → יותר כחול)', 'Strength': 'עוצמה', 'Brightness': 'בהירות', 'Reset': 'איפוס',
    // Upload
    'Uploading': 'מעלה', 'Done': 'סיום', 'Getting ready': 'מתכונן', 'Document name': 'שם המסמך', 'Type': 'סוג', 'Rules': 'תקנון',
    'Contract': 'חוזה', 'Receipt': 'קבלה', 'Other': 'אחר', 'File': 'קובץ', 'Change': 'החלפה', 'Who can see it': 'מי יכול לראות',
    'Everyone': 'כולם', 'Committee only': 'רק הוועד', 'Upload': 'העלאה', 'House rules 2026': 'תקנון הבית 2026', 'Untitled document': 'מסמך ללא שם',
    'Document added': 'המסמך נוסף', 'File too heavy': 'הקובץ כבד מדי', 'Files can be up to 10 MB. Try a smaller one.': 'אפשר להעלות קבצים עד 10MB. נסו קובץ קטן יותר.',
    'Upload failed': 'ההעלאה נכשלה', 'No connection, or something went wrong. Your file is safe, try again.': 'אין חיבור, או שמשהו השתבש. הקובץ שלך בטוח, נסו שוב.',
    'Saved to Documents': 'נשמר במסמכים', 'Animation did not load (offline?)': 'האנימציה לא נטענה (אין חיבור?)',
    // Labels for screen readers
    'Money this month, open Money': 'הכספים החודש, פתיחת כספים', 'Door code, tap to show': 'קוד כניסה, הקישו להצגה',
    'Months. Swipe to change month': 'חודשים. החליקו להחלפת חודש', 'Show': 'הצגה', 'Filter issues': 'סינון תקלות', 'Add residents': 'הוספת דיירים',
    'Search people': 'חיפוש דיירים', 'Main': 'ראשי', 'Report or upload': 'דיווח או העלאה', 'What do you want to do?': 'מה תרצו לעשות?',
    'Close': 'סגירה', 'Delete': 'מחיקה', 'How to split': 'איך לחלק', 'Back': 'חזרה', 'One floor less': 'קומה אחת פחות', 'One floor more': 'קומה אחת יותר',
    'Herzl 12, a white corner building. Open building info': 'הרצל 12, בניין פינתי לבן. פתיחת פרטי הבניין'
  };
  const plural = (n, one, two, many) => (n === 1 ? one : n === 2 && two ? two : n + ' ' + many);
  const P = [
    [/^(\d+) items?$/, (m) => (m[1] === '1' ? 'פריט אחד' : m[1] + ' פריטים')],
    [/^(\d+) apartments? still unpaid$/, (m) => (m[1] === '1' ? 'דירה אחת עדיין לא שילמה' : m[1] + ' דירות עדיין לא שילמו')],
    [/^(₪[\d,.]+) remaining for (\w+)$/, (m) => m[1] + ' נשארו לתשלום ל' + (MONTHS[m[2]] || m[2])],
    [/^(January|February|March|April|May|June|July|August|September|October|November|December) collections$/, (m) => 'גבייה של ' + MONTHS[m[1]]],
    [/^Your (January|February|March|April|May|June|July|August|September|October|November|December) fee$/, (m) => 'דמי הוועד שלכם ל' + MONTHS[m[1]]],
    [/^Reported (.+)$/, (m) => 'דווח ' + (tr(m[1]) || m[1])],
    [/^Document added by (.+)$/, (m) => 'נוסף על ידי ' + (tr(m[1]) || m[1])],
    [/^(\d+) months? to pay$/, (m) => (m[1] === '1' ? 'חודש אחד לתשלום' : m[1] + ' חודשים לתשלום')],
    [/^(\d+) more in Issues$/, (m) => m[1] + ' נוספות בתקלות'],
    [/^(\d+)–(\d+) of (\d+) (apartments|payments|issues|documents|residents)$/, (m) => '⁦' + m[1] + '–' + m[2] + '⁩ מתוך ' + m[3] + ' ' + ({ apartments: 'דירות', payments: 'תשלומים', issues: 'תקלות', documents: 'מסמכים', residents: 'דיירים' })[m[4]]],
    [/^(All|Unpaid|Paid|Open|In progress|Resolved|Denied) (\d+)$/, (m) => (tr(m[1]) || m[1]) + ' ' + m[2]],
    [/^Collected in (\w+)$/, (m) => 'נאסף ב' + (MONTHS[m[1]] || m[1])],
    [/^Remaining in (\w+)$/, (m) => 'נשאר לתשלום ב' + (MONTHS[m[1]] || m[1])],
    [/^Received in (\w+)$/, (m) => 'התקבל ב' + (MONTHS[m[1]] || m[1])],
    [/^(\d+) apartments? unpaid$/, (m) => (m[1] === '1' ? 'דירה אחת לא שילמה' : m[1] + ' דירות לא שילמו')],
    [/^(\d+) payments?$/, (m) => (m[1] === '1' ? 'תשלום אחד' : m[1] + ' תשלומים')],
    [/^(January|February|March|April|May|June|July|August|September|October|November|December) is not fully paid yet$/, (m) => MONTHS[m[1]] + ' עוד לא שולם במלואו'],
    [/^No payments in (\w+) yet\.$/, (m) => 'עדיין אין תשלומים ב' + (MONTHS[m[1]] || m[1]) + '.'],
    [/^The entrance of (.+)$/, (m) => 'הכניסה של ' + (tr(m[1]) || m[1])],
    [/^(\d+) new since your last visit\.$/, (m) => m[1] + ' חדשים מאז הביקור האחרון.'],
    [/^All (\d+) apartments$/, (m) => 'כל ' + m[1] + ' הדירות'],
    [/^(January|February|March|April|May|June|July|August|September|October|November|December) fees$/, (m) => 'דמי ועד ל' + MONTHS[m[1]]],
    [/^Remind (\d+) unpaid$/, (m) => 'תזכורת ל-' + m[1] + ' שלא שילמו'],
    [/^(₪[\d,.]+) open debt from past months$/, (m) => m[1] + ' חוב פתוח מחודשים קודמים'],
    [/^(₪[\d,.]+) overdue from earlier months$/, (m) => m[1] + ' באיחור מחודשים קודמים'],
    [/^(January|February|March|April|May|June|July|August|September|October|November|December) is not paid yet$/, (m) => MONTHS[m[1]] + ' עוד לא שולם'],
    [/^(\d+) open$/, (m) => m[1] + ' פתוחות'], [/^(\d+) in progress$/, (m) => m[1] + ' בטיפול'],
    [/^(\d+) since you last looked$/, (m) => m[1] + ' מאז הפעם הקודמת'],
    [/^(\d+)–(\d+) of (\d+)$/, (m) => m[1] + '–' + m[2] + ' מתוך ' + m[3]],
    [/^Apt (\d+) marked paid$/, (m) => 'דירה ' + m[1] + ' סומנה כשולמה'],
    [/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d+)$/, (m) => m[2] + ' ב' + ({ Jan: 'ינו׳', Feb: 'פבר׳', Mar: 'מרץ', Apr: 'אפר׳', May: 'מאי', Jun: 'יוני', Jul: 'יולי', Aug: 'אוג׳', Sep: 'ספט׳', Oct: 'אוק׳', Nov: 'נוב׳', Dec: 'דצמ׳' })[m[1]]],
    [/^(.+) was sent to the committee\.$/, (m) => (tr(m[1]) || m[1]) + ' נשלח לוועד.'],
    [/^Debt from earlier months: (₪[\d,.]+)$/, (m) => 'חוב מחודשים קודמים: ' + m[1]],
    [/^You have (₪[\d,.]+) in debt from earlier months$/, (m) => 'יש לכם חוב של ' + m[1] + ' מחודשים קודמים'],
    [/^(₪[\d,.]+) overdue$/, (m) => m[1] + ' באיחור'],
    [/^(₪[\d,.]+) due this month$/, (m) => m[1] + ' לתשלום החודש'],
    [/^(.+), tap to pay$/, (m) => (tr(m[1]) || m[1]) + ', הקישו לתשלום'],
    [/^Good (morning|afternoon|evening), (.+)$/, (m) => ({ morning: 'בוקר טוב', afternoon: 'צהריים טובים', evening: 'ערב טוב' })[m[1]] + ', ' + (tr(m[2]) || m[2])],
    [/^(\d+) of (\d+) apartments paid$/, (m) => m[1] + ' מתוך ' + m[2] + ' דירות שילמו'],
    [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/, (m) => MONTHS[m[1]] + ' ' + m[2]],
    [/^(January|February|March|April|May|June|July|August|September|October|November|December)$/, (m) => MONTHS[m[1]]],
    [/^of (₪[\d,.]+)$/, (m) => 'מתוך ' + m[1]],
    [/^Pay (₪[\d,.]+)$/, (m) => 'תשלום ' + m[1]],
    [/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d+), (\d{4})$/, (m) => m[2] + ' ב' + ({ Jan: 'ינו׳', Feb: 'פבר׳', Mar: 'מרץ', Apr: 'אפר׳', May: 'מאי', Jun: 'יוני', Jul: 'יולי', Aug: 'אוג׳', Sep: 'ספט׳', Oct: 'אוק׳', Nov: 'נוב׳', Dec: 'דצמ׳' })[m[1]] + ' ' + m[3]],
    [/^Left to pay after this: (₪[\d,.]+)$/, (m) => 'נשאר לשלם אחרי זה: ' + m[1]],
    [/^You owe (₪[\d,.]+) in total$/, (m) => 'אתם חייבים ' + m[1] + ' בסך הכול'],
    [/^(₪[\d,.]+) left$/, (m) => m[1] + ' נשאר'],
    [/^(₪[\d,.]+) paid$/, (m) => m[1] + ' שולמו'],
    [/^(₪[\d,.]+) in · (₪[\d,.]+) out$/, (m) => m[1] + ' נכנס · ' + m[2] + ' יצא'],
    [/^(\d+) months? behind$/, (m) => (+m[1] === 1 ? 'חודש אחד באיחור' : m[1] + ' חודשים באיחור')],
    [/^Reminder sent to Apt (\d+)$/, (m) => 'נשלחה תזכורת לדירה ' + m[1]],
    [/^Now (₪[\d,.]+)$/, (m) => 'עכשיו ' + m[1]],
    [/^Area of apartment (\d+)$/, (m) => 'שטח דירה ' + m[1]],
    [/^Fee for apartment (\d+)$/, (m) => 'דמי ועד דירה ' + m[1]],
    [/^Apt (\d+)$/, (m) => 'דירה ' + m[1]],
    [/^(\d+) apartments$/, (m) => m[1] + ' דירות'], [/^(\d+) residents$/, (m) => m[1] + ' דיירים'], [/^(\d+) floors$/, (m) => m[1] + ' קומות'],
    [/^Floor (\d+)$/, (m) => 'קומה ' + m[1]],
    [/^(\d+) days? ago$/, (m) => 'לפני ' + plural(+m[1], 'יום', 'יומיים', 'ימים')],
    [/^(\d+) weeks? ago$/, (m) => 'לפני ' + plural(+m[1], 'שבוע', 'שבועיים', 'שבועות')],
    [/^Apply to (\w+)$/, (m) => 'החלה על ' + (MONTHS[m[1]] || m[1])],
    [/^All (\d+) apartments marked paid$/, (m) => 'כל ' + m[1] + ' הדירות סומנו כשולמו'],
    [/^Reminder sent to (\d+) unpaid apartments$/, (m) => 'נשלחה תזכורת ל-' + m[1] + ' דירות שלא שילמו'],
    [/^(\w+) fees updated\. Past months keep theirs$/, (m) => 'הדמים ל' + (MONTHS[m[1]] || m[1]) + ' עודכנו. חודשים קודמים נשארים כמו שהיו'],
    [/^(₪[\d,.]+) for (\w+)\. Demo only, no real money moved\.$/, (m) => m[1] + ' עבור ' + (MONTHS[m[2]] || m[2]) + '. הדגמה בלבד, לא הועבר כסף אמיתי.'],
    [/^(₪[\d,.]+) per apartment$/, (m) => m[1] + ' לדירה'],
    [/^(₪[\d,.]+) to (₪[\d,.]+) per apartment$/, (m) => m[1] + ' עד ' + m[2] + ' לדירה'],
    [/^(.+) is in the building's documents\.$/, (m) => (tr(m[1]) || m[1]) + ' נמצא במסמכי הבניין.'],
    [/^Uploading (\d+)%$/, (m) => 'מעלים ' + m[1] + '%'],
    [/^(No internet connection|The server is not answering|The file did not get through|The file did not arrive|This file type is not supported)\. Try again\.$/, (m) => (tr(m[1]) || m[1]) + '. נסו שוב.'],
    [/^(.+) is ([\d.]+ MB)\. Files can be up to 10 MB\. Try a smaller one\.$/, (m) => m[1] + ' שוקל ' + m[2] + '. אפשר להעלות קבצים עד 10MB. נסו קובץ קטן יותר.'],
    [/^Copied (.+)$/, (m) => 'הועתק ' + m[1]],
    [/^(.+), paid, tap to undo$/, (m) => (tr(m[1]) || m[1]) + ', שולם, הקישו לביטול'],
    [/^(.+), unpaid, tap to mark paid$/, (m) => (tr(m[1]) || m[1]) + ', לא שולם, הקישו לסימון כשולם'],
    [/^[A-Z]{2}$/, (m) => INITIALS[m[0]] || null]
  ];
  // ---- sign-in, welcome steps, no-building home, creating a building, people, setup, admin, help
  const NEWD = {
    'Denied': 'נדחתה', 'Deny': 'דחייה', 'Deny this issue': 'דחיית התקלה', 'Mark resolved': 'סימון כטופלה', 'Start working': 'התחלת טיפול',
    'Say why. The issue closes and cannot be reopened.': 'כתבו למה. התקלה נסגרת ואי אפשר לפתוח אותה מחדש.', 'Say what was done. The issue closes and cannot be reopened.': 'כתבו מה נעשה. התקלה נסגרת ואי אפשר לפתוח אותה מחדש.',
    'The reporter sees that you are on it.': 'המדווח רואה שאתם מטפלים בזה.', 'A short note': 'הערה קצרה', 'Issue denied': 'התקלה נדחתה', 'Write a short note for the reporter': 'כתבו הערה קצרה למדווח',
    'Profile': 'פרופיל', 'Preferences': 'העדפות', 'Your profile and your preferences.': 'הפרופיל וההעדפות שלכם.', 'Language': 'שפה', 'Appearance': 'מראה', 'Auto': 'אוטומטי',
    'Your building, in one place: who lives here, what is broken, what was signed, and who paid.': 'הבניין שלכם במקום אחד: מי גר כאן, מה מקולקל, מה נחתם ומי שילם.',
    'Sign in': 'התחברות', 'Buildy is for people who live in an apartment building, or run one.': 'Buildy מיועד לאנשים שגרים בבניין דירות, או מנהלים אחד.',
    'Continue with Google': 'המשך עם Google', 'or try the demo': 'או נסו את ההדגמה', 'Continue as Dana Levi': 'המשך בתור דנה לוי',
    'Demo: no real account is used. You start as a new person who is in no building yet, and go through the welcome steps.': 'הדגמה: לא נעשה שימוש בחשבון אמיתי. מתחילים כאדם חדש שעדיין לא בבניין, ועוברים את שלבי הקבלה.',
    'Dana lives in Herzl 12. Switch between committee and resident with View as.': 'דנה גרה בהרצל 12. אפשר לעבור בין ועד לדייר באמצעות "הצגה בתור".',
    'Welcome': 'ברוכים הבאים', 'Language': 'שפה', 'Your name': 'השם שלכם', 'Appearance': 'מראה', 'Phone': 'טלפון', 'Picture': 'תמונה',
    'Choose your language': 'בחרו שפה', 'You can change it any time in Settings.': 'אפשר לשנות בכל עת בהגדרות.',
    'What should we call you?': 'איך לקרוא לכם?', 'Your neighbours and the committee will see this name.': 'השכנים והוועד יראו את השם הזה.',
    'Pick how Buildy looks': 'בחרו איך Buildy ייראה', 'Applied right away. You can change it later.': 'מוחל מיד. אפשר לשנות אחר כך.',
    'Your phone number': 'מספר הטלפון שלכם', 'Optional. Only building management can see it, to reach you when needed.': 'לא חובה. רק ניהול הבניין יכול לראות אותו, כדי ליצור קשר בעת הצורך.',
    'Add a picture': 'הוסיפו תמונה', 'Optional. Neighbours will see it next to your name. Without one, your initials are used.': 'לא חובה. השכנים יראו אותה ליד השם שלכם. בלי תמונה יוצגו ראשי התיבות.',
    'Full name': 'שם מלא', 'Phone number': 'מספר טלפון', 'Light': 'בהיר', 'Dark': 'כהה', 'Like my device': 'כמו המכשיר שלי', 'Bright, for the day': 'בהיר, ליום',
    'Easy on the eyes at night': 'נעים לעיניים בלילה', 'Follows your computer or phone': 'לפי המחשב או הטלפון שלכם', 'Upload a picture': 'העלאת תמונה',
    'Remove': 'הסרה', 'Continue': 'המשך', 'Skip': 'דלג', 'Finish': 'סיום', 'You are all set.': 'הכול מוכן.', 'Cancel': 'ביטול', 'Save': 'שמירה',
    'Waiting to be added': 'ממתינים להוספה', 'Create a building': 'יצירת בניין',
    'You are not in a building yet. Send your id to the person who runs your building, and they will add you.': 'אתם עדיין לא בבניין. שלחו את המזהה שלכם למי שמנהל את הבניין והוא יוסיף אתכם.',
    'Your user id': 'המזהה שלכם', 'Copy my id': 'העתקת המזהה שלי', 'Copied': 'הועתק', 'Check again': 'בדיקה מחדש', 'Checking…': 'בודק…', 'Not added yet': 'עדיין לא נוספתם',
    'How it works': 'איך זה עובד', 'The committee head or the management company adds you with this id, together with your apartment. Once they have, press Check again and your building appears here. Your id is not a secret, but it is yours: it is the only way to be added.': 'ראש הוועד או חברת הניהול מוסיפים אתכם לפי המזהה הזה, יחד עם הדירה שלכם. אחרי שעשו זאת לחצו "בדיקה מחדש" והבניין שלכם יופיע כאן. המזהה אינו סוד, אבל הוא שלכם: זו הדרך היחידה להיות מתווספים.',
    'Running a building yourself?': 'מנהלים בניין בעצמכם?', 'Create it in a few steps: its details, the first residents, and how fees are collected. You become its committee head or management company.': 'צרו אותו בכמה שלבים: הפרטים שלו, הדיירים הראשונים ואופן גביית הדמים. תהיו ראש הוועד או חברת הניהול שלו.',
    'Sign out': 'התנתקות', 'New building': 'בניין חדש', 'Your role': 'התפקיד שלכם', 'Name': 'שם', 'City': 'עיר', 'Address': 'כתובת', 'Details': 'פרטים', 'Contacts': 'אנשי קשר', 'Residents': 'דיירים', 'Payments': 'תשלומים', 'Review': 'סקירה',
    'What is your role?': 'מה התפקיד שלכם?', 'Whoever creates a building runs it. You can add more people to the committee later.': 'מי שיוצר בניין מנהל אותו. אפשר להוסיף עוד אנשים לוועד בהמשך.',
    'What is the building called?': 'איך קוראים לבניין?', 'Residents see this name. Often the street and the number.': 'הדיירים רואים את השם הזה. לרוב הרחוב והמספר.',
    'Which city?': 'איזו עיר?', 'Start typing and pick it from the list.': 'התחילו להקליד ובחרו מהרשימה.', 'What is the address?': 'מה הכתובת?', 'The street and the number.': 'הרחוב והמספר.',
    'A few details': 'כמה פרטים', 'Both are optional and can be changed later.': 'שניהם לא חובה וניתנים לשינוי בהמשך.',
    'How can residents reach the committee?': 'איך הדיירים יכולים ליצור קשר עם הוועד?', 'Optional. Email, WhatsApp or phone: shown to everyone in the building.': 'לא חובה. אימייל, וואטסאפ או טלפון: מוצגים לכל מי שבבניין.',
    'Who lives here?': 'מי גר כאן?', 'Optional. Add the people who already sent you their user id, and give each their apartment. You can add more later.': 'לא חובה. הוסיפו את מי ששלח לכם את המזהה שלו, ותנו לכל אחד את הדירה שלו. אפשר להוסיף עוד בהמשך.',
    'How are fees collected?': 'איך נגבים דמי הוועד?', 'This sets the defaults. You can change any apartment later.': 'זה קובע את ברירות המחדל. אפשר לשנות כל דירה בהמשך.',
    'Check and create': 'בדיקה ויצירה', 'Nothing is saved until you press Create.': 'שום דבר לא נשמר עד שתלחצו "יצירה".',
    'Committee head': 'ראש הוועד', 'Management company': 'חברת ניהול', 'You are a resident who runs the building': 'אתם דיירים שמנהלים את הבניין', 'You manage the building for its owners': 'אתם מנהלים את הבניין עבור בעליו',
    'Building name': 'שם הבניין', 'Change': 'שינוי', 'About the building': 'על הבניין', 'Door code': 'קוד כניסה', 'Optional': 'לא חובה', 'Create building': 'יצירת בניין', 'Building created': 'הבניין נוצר',
    'Description': 'תיאור', 'Please wait…': 'רק רגע…', 'A few words for new neighbours': 'כמה מילים לשכנים חדשים',
    'How is each month opened?': 'איך נפתח כל חודש?', 'Automatically': 'אוטומטית', 'By hand': 'ידנית', 'Opens on day': 'נפתח ביום', 'Monthly fee for every apartment (₪)': 'דמי ועד חודשיים לכל דירה (₪)',
    'How do people usually pay?': 'איך בדרך כלל משלמים?', 'Card': 'כרטיס', 'Cash': 'מזומן', 'Bank transfer': 'העברה בנקאית', 'Bit / PayBox': 'ביט / פייבוקס',
    'Every month opens by itself and apartments start owing the fee.': 'כל חודש נפתח מעצמו והדירות מתחילות לחייב את הדמים.', 'You open each month yourself when you are ready to collect.': 'אתם פותחים כל חודש בעצמכם כשאתם מוכנים לגבות.',
    'Optional: you can set each apartment later': 'לא חובה: אפשר להגדיר כל דירה בהמשך', 'Email': 'אימייל', 'WhatsApp': 'וואטסאפ', 'Add': 'הוספה',
    'No contacts yet. Residents see these in Building info.': 'אין עדיין אנשי קשר. הדיירים רואים אותם בפרטי הבניין.', 'User ids': 'מזהי משתמשים',
    'Paste the ids people sent you, one per line or separated by spaces': 'הדביקו את המזהים ששלחו לכם, אחד בכל שורה או מופרדים ברווחים', 'Find people': 'חיפוש אנשים', 'Looking…': 'מחפש…', 'Paste demo ids': 'הדבקת מזהי הדגמה',
    'Set for everyone': 'קביעה לכולם', 'Owner or renter': 'בעלים או שוכר', 'Owner / renter': 'בעלים / שוכר', 'Floor': 'קומה', 'Payment': 'תשלום', 'Apply': 'החלה', 'Person': 'אדם', 'Apt': 'דירה', 'Owner': 'בעלים', 'Renter': 'שוכר', 'Default': 'ברירת מחדל',
    'Already in this building': 'כבר בבניין הזה', 'Blocked from this building': 'חסום מהבניין הזה', 'This is you': 'זה אתם', 'Give every person an apartment number (each number once).': 'תנו לכל אדם מספר דירה (כל מספר פעם אחת).',
    'No new user id found in that text': 'לא נמצא בטקסט מזהה חדש', 'Paste one or more user ids first': 'הדביקו קודם מזהה אחד או יותר',
    'A building with this name and address already exists': 'בניין עם השם והכתובת האלה כבר קיים',
    // People, setup, building, settings, admin
    'People': 'אנשים', 'Everyone who lives here, and everything about their apartment.': 'כל מי שגר כאן, וכל מה שקשור לדירה שלו.', 'Add residents': 'הוספת דיירים', 'Blocked': 'חסומים',
    'Search apartment or resident': 'חיפוש דירה או דייר', 'Apartment / Resident': 'דירה / דייר', 'Floor ': 'קומה ', 'Monthly fee': 'דמי ועד חודשיים', 'Role': 'תפקיד', 'Committee': 'ועד',
    'No residents yet. Add the people who sent you their id.': 'אין עדיין דיירים. הוסיפו את מי ששלח לכם את המזהה שלו.', 'No apartment matches.': 'אין דירה שמתאימה.', 'No one is blocked.': 'אף אחד לא חסום.',
    'People you removed and blocked cannot be added to this building again until you unblock them.': 'אנשים שהסרתם וחסמתם לא יוכלו להתווסף שוב לבניין עד שתבטלו את החסימה.', 'Unblock': 'ביטול חסימה',
    'My apartment': 'הדירה שלי', 'The committee': 'הוועד', 'Lives here as': 'גר כאן בתור', 'Size': 'גודל', 'Usually paid by': 'בדרך כלל משלמים ב', 'Apartment': 'דירה', 'You are not linked to an apartment.': 'אתם לא מקושרים לדירה.',
    'Apartment number': 'מספר דירה', 'Size (m²)': 'גודל (מ״ר)', 'Monthly fee (₪)': 'דמי ועד חודשיים (₪)', 'Building default': 'ברירת המחדל של הבניין', 'Role in the building': 'תפקיד בבניין', 'Resident': 'דייר', 'Automatic': 'אוטומטי',
    'Remove and block': 'הסרה וחסימה', 'Demo resident': 'דייר הדגמה', 'Saving…': 'שומר…', 'Saved': 'נשמר', 'Adding…': 'מוסיף…', 'Loading…': 'טוען…',
    'Ask each person for the user id shown on their welcome screen, then give them their apartment.': 'בקשו מכל אדם את המזהה שמופיע במסך הקבלה שלו, ואז תנו לו את הדירה שלו.',
    'Payment setup': 'הגדרת תשלומים', 'These are the defaults for the building. You can still change the fee and payment method of each apartment in People.': 'אלה ברירות המחדל של הבניין. אפשר עדיין לשנות את הדמים ואת אופן התשלום של כל דירה באנשים.',
    'Payment setup saved': 'הגדרת התשלומים נשמרה', 'Undo changes': 'ביטול שינויים', 'Edit building': 'עריכת הבניין', 'Building saved': 'הבניין נשמר', 'None': 'ללא', 'How residents reach the committee': 'איך הדיירים יוצרים קשר עם הוועד',
    'About': 'אודות', 'Contact the committee': 'יצירת קשר עם הוועד', 'No door code yet. Add one with Edit building.': 'אין עדיין קוד כניסה. אפשר להוסיף בעריכת הבניין.', 'The committee has not added a door code yet.': 'הוועד עדיין לא הוסיף קוד כניסה.',
    'Phone': 'טלפון', 'Manage': 'ניהול', 'Rename': 'שינוי שם', 'Renamed': 'השם שונה', 'Delete document': 'מחיקת מסמך', 'Document deleted': 'המסמך נמחק', 'The file is removed for everyone. This cannot be undone.': 'הקובץ יוסר לכולם. אי אפשר לבטל.',
    'Are you sure?': 'בטוחים?', 'Send feedback': 'שליחת משוב', 'Something confusing, broken, or missing? Tell us in a few words.': 'משהו מבלבל, שבור או חסר? ספרו לנו בכמה מילים.', 'What would make Buildy better?': 'מה ישפר את Buildy?', 'Send': 'שליחה', 'Sending…': 'שולח…', 'Thank you, we got it': 'תודה, קיבלנו',
    'Profile': 'פרופיל', 'Help & about': 'עזרה ואודות', 'Help': 'עזרה', 'Account': 'חשבון', 'The demo person. Sign in as a new person to edit a profile.': 'אדם ההדגמה. התחברו כאדם חדש כדי לערוך פרופיל.', 'How the building knows you.': 'איך הבניין מכיר אתכם.',
    'Only building management sees it': 'רק ניהול הבניין רואה אותו', 'Profile saved': 'הפרופיל נשמר', 'Back to the sign-in screen': 'חזרה למסך ההתחברות', 'You can sign in again with your account': 'אפשר להתחבר שוב עם החשבון',
    'Leave this building': 'עזיבת הבניין', 'Leave building': 'עזיבה', 'You left the building': 'עזבתם את הבניין', 'Delete my account': 'מחיקת החשבון שלי', 'Delete account': 'מחיקת החשבון', 'Removes you from every building and deletes your profile': 'מסיר אתכם מכל בניין ומוחק את הפרופיל',
    'Your apartment and its payment history leave the building. The committee can add you again.': 'הדירה שלכם והיסטוריית התשלומים שלה עוזבות את הבניין. הוועד יכול להוסיף אתכם שוב.', 'You leave every building and your profile is deleted. This cannot be undone.': 'אתם עוזבים כל בניין והפרופיל נמחק. אי אפשר לבטל.',
    'Questions, ideas, and the small print.': 'שאלות, רעיונות והאותיות הקטנות.', 'Tell the Buildy team what to fix or add': 'ספרו לצוות Buildy מה לתקן או להוסיף', 'A short tour of the app': 'סיור קצר באפליקציה', 'Show me around': 'סיור באפליקציה',
    'Replay the welcome steps': 'שחזור שלבי הקבלה', 'Language, name, appearance and picture again': 'שפה, שם, מראה ותמונה שוב', 'Admin console': 'מסוף ניהול', 'Every building in Buildy': 'כל הבניינים ב-Buildy', 'Terms and privacy': 'תנאים ופרטיות', 'Version': 'גרסה', 'Web prototype': 'אב-טיפוס אינטרנט',
    'Every building in Buildy. Only you can see this page.': 'כל הבניינים ב-Buildy. רק אתם רואים את הדף הזה.', 'New building ': 'בניין חדש ', 'Search name, address or city': 'חיפוש לפי שם, כתובת או עיר', 'Building': 'בניין', 'Open issues': 'תקלות פתוחות', 'Documents': 'מסמכים', 'Open': 'פתיחה', 'Delete building': 'מחיקת הבניין', 'No building matches.': 'אין בניין שמתאים.'
  };
  Object.keys(NEWD).forEach((k) => { if (!(k in D)) D[k] = NEWD[k]; });
  P.push(
    [/^Welcome, (.+)$/, (m) => 'ברוכים הבאים, ' + m[1]],
    [/^Hello, (.+)$/, (m) => 'שלום, ' + m[1]],
    [/^Step (\d+) of (\d+)$/, (m) => 'שלב ' + m[1] + ' מתוך ' + m[2]],
    [/^(\w+) · coming soon$/, (m) => ({ Arabic: 'ערבית', Russian: 'רוסית', French: 'צרפתית', Spanish: 'ספרדית' })[m[1]] ? ({ Arabic: 'ערבית', Russian: 'רוסית', French: 'צרפתית', Spanish: 'ספרדית' })[m[1]] + ' · בקרוב' : null],
    [/^(Hebrew|English)$/, (m) => (m[1] === 'Hebrew' ? 'עברית' : 'אנגלית')],
    [/^(Residents|Blocked) (\d+)$/, (m) => (m[1] === 'Residents' ? 'דיירים ' : 'חסומים ') + m[2]],
    [/^Opens by itself on day (\d+)$/, (m) => 'נפתח מעצמו ביום ' + m[1]],
    [/^Fee: (₪[\d,]+)$/, (m) => 'דמים: ' + m[1]],
    [/^Usually paid by: (.+)$/, (m) => 'בדרך כלל משלמים ב: ' + (tr(m[1]) || m[1])],
    [/^Apt (\d+)$/, (m) => 'דירה ' + m[1]],
    [/^Add (\d*) ?to the building$/, (m) => 'הוספה' + (m[1] ? ' של ' + m[1] : '') + ' לבניין'],
    [/^(\d+) residents? added$/, (m) => (m[1] === '1' ? 'דייר אחד נוסף' : m[1] + ' דיירים נוספו')],
    [/^Type “(.+)” to confirm$/, (m) => 'הקלידו „' + m[1] + '” לאישור'],
    [/^Delete (.+)\?$/, (m) => 'למחוק את ' + (tr(m[1]) || m[1]) + '?'],
    [/^Leave (.+)\?$/, (m) => 'לעזוב את ' + (tr(m[1]) || m[1]) + '?'],
    [/^Remove (.+)\?$/, (m) => 'להסיר את ' + (tr(m[1]) || m[1]) + '?'],
    [/^Remove and block (.+)\?$/, (m) => 'להסיר ולחסום את ' + (tr(m[1]) || m[1]) + '?'],
    [/^(.+) removed( and blocked)?$/, (m) => (tr(m[1]) || m[1]) + ' הוסר' + (m[2] ? ' ונחסם' : '')],
    [/^(.+) can be added again$/, (m) => (tr(m[1]) || m[1]) + ' יכול להתווסף שוב'],
    [/^(\d+) apartments, (\d+) documents and (\d+) issues are deleted for everyone\. This cannot be undone\.$/, (m) => m[1] + ' דירות, ' + m[2] + ' מסמכים ו-' + m[3] + ' תקלות יימחקו לכולם. אי אפשר לבטל.'],
    [/^Your apartment in (.+)\. To change something, ask the committee\.$/, (m) => 'הדירה שלכם ב' + (tr(m[1]) || m[1]) + '. כדי לשנות משהו, פנו לוועד.'],
    [/^Apartment (\d+) and its payments leave the building\.( They cannot be added again until you unblock them\.| You can add them again later\.)$/, (m) => 'דירה ' + m[1] + ' והתשלומים שלה עוזבים את הבניין.' + (m[2].indexOf('cannot') > 0 ? ' אי אפשר יהיה להוסיף אותם שוב עד שתבטלו את החסימה.' : ' אפשר להוסיף אותם שוב בהמשך.')],
    [/^Your apartment is removed from (.+)$/, (m) => 'הדירה שלכם מוסרת מ' + (tr(m[1]) || m[1])],
    [/^The entrance of (.+)$/, (m) => 'הכניסה של ' + (tr(m[1]) || m[1])],
    [/^(\d+) \/ (\d+)$/, (m) => m[1] + ' / ' + m[2]],
    [/^Email: (.+)$/, (m) => 'אימייל: ' + m[1]],
    [/^WhatsApp: (.+)$/, (m) => 'וואטסאפ: ' + m[1]],
    [/^Phone: (.+)$/, (m) => 'טלפון: ' + m[1]],
    [/^(.+) · Apt (\d+) · (Owner|Renter)$/, (m) => (tr(m[1]) || m[1]) + ' · דירה ' + m[2] + ' · ' + (m[3] === 'Owner' ? 'בעלים' : 'שוכר')]
  );
  // ---- the web app on the real server: opening months, people with several apartments, who pays, files, admin
  const NEWD2 = {
    'Preparing the file': 'מכינים את הקובץ', 'Saving': 'שומרים', 'Still saving, almost there': 'עדיין שומרים, כמעט סיימנו', 'Sending': 'שולחים', 'Still sending, one moment': 'עדיין שולחים, עוד רגע',
    'No internet connection': 'אין חיבור לאינטרנט', 'The server is not answering': 'השרת לא עונה', 'The file did not get through': 'הקובץ לא הגיע ליעד', 'The file did not arrive': 'הקובץ לא הגיע ליעד',
    'This file type is not supported': 'סוג הקובץ הזה לא נתמך', 'These files are too heavy together. Send them in two updates.': 'הקבצים כבדים מדי ביחד. שלחו אותם בשני עדכונים.',
    'or sign in as a test person': 'או התחברו כאדם לבדיקה', 'Google sign-in is not set up on this computer.': 'ההתחברות עם Google לא מוגדרת במחשב הזה.', 'Another test person': 'עוד אדם לבדיקה',
    'Open this month': 'פתיחת החודש', 'Opening…': 'פותח…', 'Month opened': 'החודש נפתח', 'Not open yet': 'עוד לא נפתח', 'Not open': 'לא נפתח', 'To do': 'לעשות', 'Reminder': 'תזכורת', 'Payment reminder': 'תזכורת תשלום',
    'Apartments start owing their fee when you open the month.': 'הדירות מתחילות לחייב את הדמים כשפותחים את החודש.', 'Your setup opens months by hand.': 'לפי ההגדרה שלכם, החודשים נפתחים ידנית.',
    'Open it so apartments start owing the fee': 'פתחו אותו כדי שהדירות יתחילו לחייב את הדמים', 'This month is not open yet': 'החודש עוד לא נפתח',
    'Kind': 'סוג', 'Members': 'חברים', 'Management company': 'חברת ניהול', 'No apartment': 'ללא דירה', 'No apartment yet': 'עדיין בלי דירה', 'Floor not set': 'קומה לא נקבעה', 'Resident': 'דייר', 'Apartments': 'דירות', 'Apartment': 'דירה',
    'Everyone who lives here, and everything about their apartments.': 'כל מי שגר כאן, וכל מה שקשור לדירות שלהם.', 'No resident matches.': 'אין דייר שמתאים.',
    'Pays the fee': 'משלם את הדמים', 'Who pays the fee?': 'מי משלם את הדמים?', 'Who lives here': 'מי גר כאן', 'Me': 'אני', 'Add an apartment': 'הוספת דירה', 'Role in the building (admin)': 'תפקיד בבניין (מנהל)',
    'As an owner you decide who pays. Only that person sees the Pay button.': 'כבעלים אתם מחליטים מי משלם. רק האדם הזה רואה את כפתור התשלום.',
    'Their apartments leave them. The apartments, their payments and what they wrote stay in the building. They cannot be added again until you unblock them.': 'הדירות שלהם נפרדות מהם. הדירות, התשלומים ומה שכתבו נשארים בבניין. אי אפשר להוסיף אותם שוב עד שתבטלו את החסימה.',
    'Their apartments leave them. The apartments, their payments and what they wrote stay in the building. You can add them again later.': 'הדירות שלהם נפרדות מהם. הדירות, התשלומים ומה שכתבו נשארים בבניין. אפשר להוסיף אותם שוב בהמשך.',
    'Attach a file': 'צירוף קובץ', 'Updates can be added once the committee starts working on it.': 'אפשר להוסיף עדכונים אחרי שהוועד מתחיל לטפל בתקלה.',
    'Every building in Buildy. Only admins can see this page.': 'כל הבניינים ב-Buildy. רק מנהלים רואים את הדף הזה.',
    'Real': 'אמיתי', 'What the Pay button gets': 'מה כפתור התשלום מקבל', 'What the upload animation ends with': 'איך מסתיימת אנימציית ההעלאה', 'What the report animation ends with': 'איך מסתיימת אנימציית הדיווח',
    'Force a failed answer on the screens that show one. Real means the server answers. Switch between committee and resident with View as in the menu.': 'אפשר לכפות תשובה שנכשלה במסכים שמציגים כזו. „אמיתי” אומר שהשרת עונה. עוברים בין ועד לדייר עם „צפייה כ” בתפריט.',
    'Nothing is sent outside the app yet. Payment reminders show up on Home.': 'שום דבר לא נשלח מחוץ לאפליקציה עדיין. תזכורות תשלום מופיעות בבית.', 'Paid by card': 'משלמים בכרטיס',
    'No file chosen': 'לא נבחר קובץ', 'Press Change to pick one': 'לחצו על „החלפה” כדי לבחור', 'Choose a file first': 'בחרו קודם קובץ', 'Image': 'תמונה', 'Document': 'מסמך', 'Other': 'אחר',
    'These are the defaults for the building. You can still change the fee of each apartment in the fee calculator.': 'אלה ברירות המחדל של הבניין. אפשר עדיין לשנות את הדמים של כל דירה במחשבון הדמים.',
    'It becomes each apartment\'s monthly fee from now on. Months already paid keep theirs.': 'זה הופך לדמי הוועד החודשיים של כל דירה מעכשיו. חודשים ששולמו נשארים כמו שהיו.',
    'Applying…': 'מחיל…', 'Areas come from People: open a resident to set the size of their apartment.': 'השטחים מגיעים מדף האנשים: פתחו דייר כדי לקבוע את גודל הדירה שלו.', 'no area': 'אין שטח',
    'Committee head': 'ראש ועד', 'Admin': 'מנהל מערכת', 'No residents yet': 'עדיין אין דיירים', 'None yet': 'עדיין אין',
    'Something broken or missing? Tell the committee.': 'משהו שבור או חסר? ספרו לוועד.', 'Rules, contracts, receipts.': 'חוקים, חוזים, קבלות.', 'The name, city and address are changed by a Buildy admin.': 'את השם, העיר והכתובת משנה מנהל של Buildy.'
  };
  Object.keys(NEWD2).forEach((k) => { if (!(k in D)) D[k] = NEWD2[k]; });
  // ---- the open demo building (pretend content, its notice and dialogs) and payments "coming soon"
  const NEWD3 = {
    'Manage people': 'ניהול דיירים', 'Demo': 'דמו', 'Demo building': 'בניין דמו', 'See a demo building': 'צפייה בבניין דמו', 'What is this?': 'מה זה?',
    'Pretend neighbours': 'שכנים מדומים', 'nothing here is real': 'שום דבר כאן לא אמיתי',
    'A pretend building with pretend neighbours, so you can see how Buildy works without a building of your own. Nothing in it is real. What visitors add is cleared every 24 hours.': 'בניין מדומה עם שכנים מדומים, כדי לראות איך Buildy עובד גם בלי בניין משלכם. שום דבר בו לא אמיתי. מה שמבקרים מוסיפים נמחק כל 24 שעות.',
    'As a resident': 'כדייר', 'See your fee, pay it (pretend money), report an issue, read the documents.': 'לראות את דמי הוועד, לשלם (בכסף מדומה), לדווח על תקלה ולקרוא מסמכים.',
    'As the committee head': 'כראש ועד', 'Run the building: collect fees, follow up on issues, manage the people.': 'לנהל את הבניין: לגבות דמי ועד, לעקוב אחרי תקלות ולנהל את הדיירים.',
    'This is how you see it now.': 'ככה אתם רואים אותו עכשיו.',
    'This is a demo building': 'זה בניין דמו', 'Nothing here is real.': 'שום דבר כאן לא אמיתי.',
    'The neighbours, issues, documents and payments are made up to show a building that is in use.': 'השכנים, התקלות, המסמכים והתשלומים מומצאים, כדי להראות בניין שחיים בו.',
    'Try anything.': 'נסו הכל.', 'Pay a fee, report an issue, upload a document, mark apartments paid. No real money moves.': 'שלמו דמי ועד, דווחו על תקלה, העלו מסמך, סמנו דירות ששילמו. שום כסף אמיתי לא עובר.',
    'It clears itself.': 'הוא מתנקה מעצמו.', 'Other visitors see what you add': 'מבקרים אחרים רואים את מה שאתם מוסיפים', 'until then, so keep it friendly.': 'עד אז, אז שמרו על אווירה נעימה.',
    'Switch how you see it': 'החלפת התפקיד שלכם', 'Leave the demo': 'יציאה מהדמו', 'Got it': 'הבנתי', 'Leave': 'יציאה',
    'Leave the demo building?': 'לצאת מבניין הדמו?', 'You can come back any time from the Demo button in the buildings bar.': 'אפשר לחזור בכל זמן דרך כפתור הדמו בסרגל הבניינים.', 'You left the demo building': 'יצאתם מבניין הדמו',
    'Just looking around?': 'רק מסתכלים?',
    'See a demo building: pretend neighbours, pretend money, every feature working. Nothing in it is real, and what visitors add is cleared every 24 hours.': 'צפו בבניין דמו: שכנים מדומים, כסף מדומה, וכל הפיצ׳רים עובדים. שום דבר בו לא אמיתי, ומה שמבקרים מוסיפים נמחק כל 24 שעות.',
    'Coming soon': 'בקרוב', 'Payments in the app': 'תשלומים באפליקציה', 'Payments in the app are a feature for later': 'תשלומים באפליקציה יגיעו בהמשך',
    'Buildy is a very small project for now. Until payments arrive, collect fees the way you do today (bank transfer, Bit, cash).': 'Buildy הוא פרויקט קטן מאוד בינתיים. עד שהתשלומים יגיעו, גבו את דמי הוועד כמו היום (העברה בנקאית, ביט, מזומן).',
    'Would your building use it?': 'הבניין שלכם היה משתמש בזה?', 'Tell us': 'ספרו לנו', ', we would be glad to hear.': ', נשמח לשמוע.',
    // answers from the server about the demo building
    'In the demo building you can change the pretend neighbours, not other visitors': 'בבניין הדמו אפשר לשנות את השכנים המדומים, לא מבקרים אחרים',
    "Real people can't be added to the demo building": 'אי אפשר להוסיף אנשים אמיתיים לבניין הדמו', "The demo building's details stay as they are": 'פרטי בניין הדמו נשארים כמו שהם',
    "Contact links can't be added in the demo building": 'אי אפשר להוסיף קישורי קשר בבניין הדמו', 'The demo building is full right now, try again tomorrow': 'בניין הדמו מלא כרגע, נסו שוב מחר',
    'The demo building is not available right now': 'בניין הדמו לא זמין כרגע', 'There is no demo building right now': 'אין כרגע בניין דמו',
    // the pretend content itself
    'Buildy Demo Building': 'בניין הדמו של Buildy', '1 Demo St': 'רחוב הדמו 1',
    'A pretend building with pretend neighbours, open to everyone who wants to see how Buildy works. What visitors add is cleared every 24 hours.': 'בניין מדומה עם שכנים מדומים, פתוח לכל מי שרוצה לראות איך Buildy עובד. מה שמבקרים מוסיפים נמחק כל 24 שעות.',
    'Light is out in the stairwell': 'האור בחדר המדרגות כבה', 'The light between floors 2 and 3 has been flickering and now it is off.': 'האור בין קומה 2 ל-3 הבהב, ועכשיו הוא כבוי.',
    'Water leak in the garage': 'נזילת מים בחניון', 'There is a puddle under the pipe near spot 4 every morning.': 'כל בוקר יש שלולית מתחת לצינור ליד חניה 4.', 'A plumber is coming on Thursday.': 'אינסטלטור מגיע ביום חמישי.',
    'Elevator stops between floors': 'המעלית נעצרת בין קומות', 'It stopped for a minute between 3 and 4 this morning, then went on.': 'הבוקר היא נעצרה לדקה בין קומה 3 ל-4 ואז המשיכה.', 'The service company is booked for tomorrow.': 'חברת השירות מוזמנת למחר.',
    'Intercom does not ring in apartment 12': 'האינטרקום לא מצלצל בדירה 12', 'Guests press 12 and nothing rings upstairs.': 'אורחים לוחצים 12 ולמעלה שום דבר לא מצלצל.',
    'Gate remote does not open the gate': 'השלט לא פותח את השער', 'The remote needs a new battery or a re-pair.': 'השלט צריך סוללה חדשה או צימוד מחדש.', 'Battery replaced, works again.': 'הסוללה הוחלפה, עובד שוב.',
    'Paint the lobby walls': 'לצבוע את קירות הלובי', 'The lobby walls are scratched from moving furniture.': 'קירות הלובי שרוטים מהובלות רהיטים.', "Not in this year's budget; we will bring it up at the yearly meeting.": 'לא בתקציב של השנה, נעלה את זה באסיפה השנתית.',
    'Garden sprinklers run at noon': 'הממטרות בגינה פועלות בצהריים', 'They water at the hottest hour, most of it evaporates.': 'הן משקות בשעה הכי חמה, ורוב המים מתאדים.', 'Timer moved to 05:30.': 'הטיימר הועבר ל-05:30.',
    'Stairwell': 'חדר מדרגות', 'Entrance': 'כניסה', 'Garden': 'גינה',
    'House rules': 'תקנון הבית', 'Cleaning schedule': 'לוח ניקיון', 'Elevator service contract': 'חוזה שירות למעלית', 'Garden renovation quote': 'הצעת מחיר לשיפוץ הגינה'
  };
  Object.keys(NEWD3).forEach((k) => { if (!(k in D)) D[k] = NEWD3[k]; });
  P.push([/^What visitors add or change is wiped every 24 hours(?: \(next time in about (\d+) h\))?, and the pretend content comes back\.$/, (m) => 'מה שמבקרים מוסיפים או משנים נמחק כל 24 שעות' + (m[1] ? ' (בפעם הבאה בעוד כ-' + m[1] + ' שעות)' : '') + ', והתוכן המדומה חוזר.']);
  const MONTHS_RE = '(January|February|March|April|May|June|July|August|September|October|November|December)';
  P.push(
    [new RegExp('^' + MONTHS_RE + ' is not open yet$'), (m) => MONTHS[m[1]] + ' עוד לא נפתח'],
    [/^It also opens by itself on day (\d+)\.$/, (m) => 'הוא גם נפתח מעצמו ביום ' + m[1] + '.'],
    [/^Apt (\d+) is paid by (.+)\.$/, (m) => 'דירה ' + m[1] + ' משולמת על ידי ' + (tr(m[2]) || m[2]) + '.'],
    [new RegExp('^' + MONTHS_RE + ' fees updated\\. Paid months keep theirs$'), (m) => 'הדמים ל' + MONTHS[m[1]] + ' עודכנו. חודשים ששולמו נשארים כמו שהיו'],
    [/^(\d+) apartments? could not change: (.+)$/, (m) => (m[1] === '1' ? 'דירה אחת לא השתנתה' : m[1] + ' דירות לא השתנו') + ': ' + m[2]],
    [/^You can remind the committee again on (.+)$/, (m) => 'אפשר להזכיר לוועד שוב ב' + (tr(m[1]) || m[1])],
    [/^(\d+) files? attached\. Write an update$/, (m) => (m[1] === '1' ? 'קובץ אחד מצורף' : m[1] + ' קבצים מצורפים') + '. כתבו עדכון'],
    [/^All (\d+) residents$/, (m) => 'כל ' + m[1] + ' הדיירים'],
    [/^(\d+) members?, (\d+) documents? and (\d+) issues? are deleted for everyone\. This cannot be undone\.$/, (m) => m[1] + ' חברים, ' + m[2] + ' מסמכים ו-' + m[3] + ' תקלות יימחקו לכולם. אי אפשר לבטל.'],
    [/^(\d+ · (Owner|Renter))(, \d+ · (Owner|Renter))*$/, (m) => m[0].replace(/Owner/g, 'בעלים').replace(/Renter/g, 'שוכר')],
    [/^Apt (\d+(, \d+)*)$/, (m) => 'דירה ' + m[1]]
  );
  function tr(t) {
    if (D[t] !== undefined) return D[t];
    if (NAMES[t]) return NAMES[t];
    for (const [re, fn] of P) { const m = t.match(re); if (m) { const r = fn(m); if (r) return r; } }
    if (t.includes(' · ')) { const parts = t.split(' · '), out = parts.map((x) => tr(x) || x); if (out.some((x, i) => x !== parts[i])) return out.join(' · '); }
    return null;
  }

  let lang = 'en';
  try { lang = localStorage.getItem('buildy-lang') || 'en'; } catch (e) {}
  const origText = new Map(), origAttr = new Map(), ATTRS = ['placeholder', 'aria-label'];
  const skip = (el) => !el || el.closest('script, style, svg, pre, [data-no-tr]');
  function doText(n) {
    if (skip(n.parentElement)) return;
    const raw = n.nodeValue, t = raw.trim();
    if (!t || !/[A-Za-z]/.test(t)) return;
    const h = tr(t);
    if (h == null) return;
    if (!origText.has(n)) origText.set(n, raw);
    n.nodeValue = raw.replace(t, h);
  }
  function doAttrs(el) {
    if (skip(el)) return;
    ATTRS.forEach((a) => {
      const v = el.getAttribute(a); if (!v || !/[A-Za-z]/.test(v)) return;
      const h = tr(v); if (h == null) return;
      const o = origAttr.get(el) || {}; if (!(a in o)) o[a] = v; origAttr.set(el, o);
      el.setAttribute(a, h);
    });
    if (el.tagName === 'INPUT' && el.type !== 'range' && el.value && D[el.value]) { el.dataset.enValue = el.value; el.value = D[el.value]; }
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    doAttrs(root);
    root.querySelectorAll('*').forEach(doAttrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) doText(n);
  }
  const mo = new MutationObserver((list) => {
    if (lang !== 'he') return;
    list.forEach((r) => {
      if (r.type === 'childList') r.addedNodes.forEach(walk);
      else if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'attributes') doAttrs(r.target);
    });
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });

  function setLang(l) {
    lang = l;
    try { localStorage.setItem('buildy-lang', l); } catch (e) {}
    document.documentElement.lang = l;
    if (l === 'he') walk(document.body);
    else {
      origText.forEach((v, n) => { if (n.isConnected) n.nodeValue = v; }); origText.clear();
      origAttr.forEach((o, el) => Object.keys(o).forEach((a) => el.setAttribute(a, o[a]))); origAttr.clear();
      document.querySelectorAll('input[data-en-value]').forEach((el) => { el.value = el.dataset.enValue; delete el.dataset.enValue; });
    }
    document.querySelectorAll('#langSeg [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    try { if (window.__onLang) window.__onLang(l); } catch (e) {}
  }
  document.getElementById('langSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
  window.setLang = setLang;
  setLang(lang);
})();


export {};
