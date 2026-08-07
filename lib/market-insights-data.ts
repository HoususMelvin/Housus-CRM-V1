export type Article = {
  id: string;
  title: string;
  source: string;
  time: string;
  url?: string;
  featured?: boolean;
};

export const ARTICLES: Article[] = [
  { id: '1', title: 'KLCC Prices Hold Steady Into Q3', source: 'The Edge Malaysia', time: '2 hrs ago', url: 'https://theedgemalaysia.com/' },
  { id: '2', title: 'Bank Negara Holds OPR at 3.00%', source: 'Bloomberg', time: '5 hrs ago', url: 'https://www.bloomberg.com/' },
  { id: '3', title: 'What First-Time Buyers Ask Us Most', source: 'Housus Journal', time: 'Yesterday', featured: true },
  { id: '4', title: 'Mont Kiara Rental Yields Tick Up', source: 'i3investor', time: 'Yesterday', url: 'https://klse.i3investor.com/web/headline/news' },
];
