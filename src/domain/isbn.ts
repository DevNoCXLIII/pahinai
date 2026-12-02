export function normalizeIsbn(input: string) {
  return input.replaceAll(/[\s-]/g, "").toUpperCase();
}

export function isValidIsbn(input: string) {
  const isbn = normalizeIsbn(input);

  if (isbn.length === 10) {
    return isValidIsbn10(isbn);
  }

  if (isbn.length === 13) {
    return isValidIsbn13(isbn);
  }

  return false;
}

function isValidIsbn10(isbn: string) {
  if (!/^\d{9}[\dX]$/.test(isbn)) {
    return false;
  }

  const sum = isbn.split("").reduce((total, character, index) => {
    const value = character === "X" ? 10 : Number(character);
    return total + value * (10 - index);
  }, 0);

  return sum % 11 === 0;
}

function isValidIsbn13(isbn: string) {
  if (!/^\d{13}$/.test(isbn)) {
    return false;
  }

  const sum = isbn.split("").reduce((total, character, index) => {
    const value = Number(character);
    return total + value * (index % 2 === 0 ? 1 : 3);
  }, 0);

  return sum % 10 === 0;
}
