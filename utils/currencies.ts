export interface MarketPreset {
    countryCode: string;
    countryName: string;
    currency: 'EUR' | 'USD' | 'CAD' | 'AUD' | 'SEK' | 'NOK' | 'DKK' | 'KRW';
    taxLabel: string;
    defaultTaxRate: number;
    locale: string;
  }
  
  export const MARKET_PRESETS: MarketPreset[] = [
    { countryCode: 'FR', countryName: 'France / Union Européenne', currency: 'EUR', taxLabel: 'TVA', defaultTaxRate: 20, locale: 'fr-FR' },
    { countryCode: 'US', countryName: 'United States', currency: 'USD', taxLabel: 'Sales Tax', defaultTaxRate: 8.5, locale: 'en-US' },
    { countryCode: 'CA', countryName: 'Canada', currency: 'CAD', taxLabel: 'GST/HST', defaultTaxRate: 5, locale: 'en-CA' },
    { countryCode: 'AU', countryName: 'Australia', currency: 'AUD', taxLabel: 'GST', defaultTaxRate: 10, locale: 'en-AU' },
    { countryCode: 'SE', countryName: 'Sverige (Suède)', currency: 'SEK', taxLabel: 'Moms', defaultTaxRate: 25, locale: 'sv-SE' },
    { countryCode: 'NO', countryName: 'Norge (Norvège)', currency: 'NOK', taxLabel: 'MVA', defaultTaxRate: 25, locale: 'nb-NO' },
    { countryCode: 'DK', countryName: 'Danmark', currency: 'DKK', taxLabel: 'Moms', defaultTaxRate: 25, locale: 'da-DK' },
    { countryCode: 'KR', countryName: '대한민국 (Corée du Sud)', currency: 'KRW', taxLabel: '부가세', defaultTaxRate: 10, locale: 'ko-KR' },
  ];
  
  /**
   * Formate un montant selon la devise et les standards locaux (gère le zéro décimale pour le Won KRW)
   */
  export function formatMoney(amount: number, currency: string = 'EUR'): string {
    const safeAmount = isNaN(amount) ? 0 : amount;
    const preset = MARKET_PRESETS.find((p) => p.currency === currency);
    const locale = preset ? preset.locale : 'fr-FR';
  
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: currency === 'KRW' ? 0 : 2,
      maximumFractionDigits: currency === 'KRW' ? 0 : 2,
    }).format(safeAmount);
  }