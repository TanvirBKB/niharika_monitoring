const onesEn = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tensEn = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const onesBn = ["", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়", "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ"];

function underHundredEn(n: number): string {
  if (n < 20) return onesEn[n];
  const tens = tensEn[Math.floor(n / 10)];
  const remainder = n % 10;
  return `${tens}${remainder ? ` ${onesEn[remainder]}` : ""}`;
}

function underHundredBn(n: number): string {
  if (n < 20) return onesBn[n];
  const tens = ["", "", "বিশ", "ত্রিশ", "চল্লিশ", "পঞ্চাশ", "ষাট", "সত্তর", "আশি", "নব্বই"];
  const remainder = n % 10;
  return `${tens[Math.floor(n / 10)]}${remainder ? ` ${onesBn[remainder]}` : ""}`;
}

function toWordsSouthAsianEn(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "";
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const hundred = Math.floor(n / 100);
  n %= 100;
  const parts: string[] = [];
  if (crore) parts.push(`${crore < 100 ? underHundredEn(crore) : crore} Crore`);
  if (lakh) parts.push(`${lakh < 100 ? underHundredEn(lakh) : lakh} Lakh`);
  if (thousand) parts.push(`${thousand < 100 ? underHundredEn(thousand) : thousand} Thousand`);
  if (hundred) parts.push(`${onesEn[hundred]} Hundred`);
  if (n) parts.push(underHundredEn(n));
  return parts.join(" ");
}

function toWordsSouthAsianBn(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "";
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const hundred = Math.floor(n / 100);
  n %= 100;
  const parts: string[] = [];
  if (crore) parts.push(`${crore < 100 ? underHundredBn(crore) : crore} কোটি`);
  if (lakh) parts.push(`${lakh < 100 ? underHundredBn(lakh) : lakh} লাখ`);
  if (thousand) parts.push(`${thousand < 100 ? underHundredBn(thousand) : thousand} হাজার`);
  if (hundred) parts.push(`${onesBn[hundred]} শত`);
  if (n) parts.push(underHundredBn(n));
  return parts.join(" ");
}

export function amountInWords(value: string | number, locale: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return "";
  const whole = Math.floor(amount);
  const words = locale === "bn"
    ? toWordsSouthAsianBn(whole)
    : toWordsSouthAsianEn(whole);
  if (!words) return "";
  return locale === "bn" ? `${words} টাকা` : `${words} Taka`;
}
