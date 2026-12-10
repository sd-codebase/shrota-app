/**
 * What each kind of field accepts. `filter*` functions run on every keystroke and silently drop characters
 * the field can never hold (so a paste is cleaned too); `is*` functions are checked when the form is sent.
 */

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‍﻿]/g;


// The app's JS engine (Hermes) has no \p{L} support, so letters are listed by Unicode range: Latin, Devanagari
// (Marathi/Hindi) and the other Indian scripts, Arabic script for Urdu. Each script's own digits are left out.
const LETTERS =
  'A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F' +
  '\\u0900-\\u0965\\u0970-\\u097F' + // Devanagari
  '\\u0980-\\u09E5\\u09F0-\\u09FF' + // Bengali
  '\\u0A00-\\u0A65\\u0A70-\\u0A7F' + // Gurmukhi
  '\\u0A80-\\u0AE5\\u0AF0-\\u0AFF' + // Gujarati
  '\\u0B00-\\u0B65\\u0B70-\\u0B7F' + // Odia
  '\\u0B80-\\u0BE5\\u0BF0-\\u0BFF' + // Tamil
  '\\u0C00-\\u0C65\\u0C70-\\u0C7F' + // Telugu
  '\\u0C80-\\u0CE5\\u0CF0-\\u0CFF' + // Kannada
  '\\u0D00-\\u0D65\\u0D70-\\u0D7F' + // Malayalam
  '\\u0600-\\u065F\\u066A-\\u06EF\\u06FA-\\u06FF'; // Urdu
const DIGITS = '0-9\\u0966-\\u096F';
const re = (source: string, flags: string) => new RegExp(source, flags);
const NOT_NAME = re(`[^${LETTERS} .'-]`, 'g');
const NAME_OK = re(`^[${LETTERS}][${LETTERS} .'-]*$`, '');
const NOT_PLACE = re(`[^${LETTERS} .'()-]`, 'g');
const NOT_LANDMARK = re(`[^${LETTERS}${DIGITS} .,'()/#&-]`, 'g');
const NOT_ADDRESS = re(`[^${LETTERS}${DIGITS} \\n.,'()/#&:-]`, 'g');

export const LIMITS = {
  name: 60,
  email: 254,
  place: 100,
  landmark: 200,
  address: 500,
  pin: 6,
  phone: 10,
  subject: 120,
  search: 100,
} as const;

export const filterDigits = (text: string, max: number): string => text.replace(/\D/g, '').slice(0, max);

/** A person's name in any script: letters, combining marks, spaces and . ' - only. */
export const filterName = (text: string): string =>
  text
    .replace(NOT_NAME, '')
    .replace(/ {2,}/g, ' ')
    .replace(/^[ .'-]+/, '')
    .slice(0, LIMITS.name);

export const isValidName = (name: string): boolean => NAME_OK.test(name.trim()) && name.trim().length >= 2;

/** E-mail: printable ASCII without spaces. */
export const filterEmail = (text: string): string => text.replace(/[^\x21-\x7E]/g, '').slice(0, LIMITS.email);

export const isValidEmail = (email: string): boolean =>
  email.length <= LIMITS.email && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(email.trim());

/** Indian mobile numbers start with 6-9; other countries only need the right length. */
export const isValidPhone = (digits: string, countryCode: string): boolean =>
  countryCode === '91' ? /^[6-9]\d{9}$/.test(digits) : /^\d{10}$/.test(digits);

export const phoneError = (countryCode: string): string =>
  countryCode === '91' ? 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9' : 'Please enter a valid 10-digit WhatsApp number';

/** Tahsil, district, state: letters (any script), spaces and . ' - ( ) only. */
export const filterPlace = (text: string): string =>
  text.replace(NOT_PLACE, '').replace(/ {2,}/g, ' ').replace(/^[ .'()-]+/, '').slice(0, LIMITS.place);

/** Village / landmark may also carry numbers (Plot 5, Ward 3). */
export const filterLandmark = (text: string): string =>
  text.replace(NOT_LANDMARK, '').replace(/ {2,}/g, ' ').replace(/^[ .,'()/#&-]+/, '').slice(0, LIMITS.landmark);

/** Street address: letters, numbers, spaces, line breaks and , . / # ( ) - : & ' only. */
export const filterAddress = (text: string): string =>
  text.replace(NOT_ADDRESS, '').replace(/ {2,}/g, ' ').replace(/\n{3,}/g, '\n\n').replace(/^[\s.,'()/#&:-]+/, '').slice(0, LIMITS.address);

export const isValidPin = (pin: string): boolean => /^[1-9]\d{5}$/.test(pin);

/** One line of free text (subject, search): no line breaks or control characters. */
export const filterSingleLine = (text: string, max: number): string =>
  text.replace(/[\r\n\t]+/g, ' ').replace(CONTROL_CHARS, '').replace(/ {2,}/g, ' ').replace(/^ /, '').slice(0, max);

/** Several lines of free text (messages, reviews): anything printable, emoji included. */
export const filterFreeText = (text: string, max: number): string => text.replace(CONTROL_CHARS, '').replace(/\n{4,}/g, '\n\n\n').slice(0, max);
