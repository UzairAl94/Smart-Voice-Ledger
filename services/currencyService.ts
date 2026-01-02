
export const currencyService = {
  async getExchangeRate(from: string, to: string): Promise<number> {
    if (from === to) return 1;
    
    try {
      // Using open.er-api.com (Free, no key required, updates daily/hourly)
      const response = await fetch(`https://open.er-api.com/v6/latest/${from}`);
      const data = await response.json();
      
      if (data && data.rates && data.rates[to]) {
        return data.rates[to];
      }
      return 1;
    } catch (error) {
      console.error("Failed to fetch exchange rate", error);
      return 1; // Fallback to 1:1 if offline or error
    }
  }
};
