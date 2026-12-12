export interface SampleDatasetMeta {
  id: string;
  title: string;
  fileName: string;
  description: string;
  generateCsv: () => string;
}

export const SAMPLE_DATASETS: SampleDatasetMeta[] = [
  {
    id: 'retail_sales',
    title: 'Retail E-Commerce Sales',
    fileName: 'retail_ecommerce_orders.csv',
    description: 'Transactional orders with dates, categories, unit price, discount, shipping, and profit.',
    generateCsv: () => {
      const lines = [
        'Order_ID,Order_Date,Region,Category,Sub_Category,Customer_Segment,Units_Sold,Unit_Price,Discount_Pct,Shipping_Cost,Total_Revenue,Profit,Returned',
      ];
      const regions = ['North', 'South', 'East', 'West'];
      const categories = [
        { cat: 'Technology', sub: 'Laptops', basePrice: 890 },
        { cat: 'Technology', sub: 'Accessories', basePrice: 65 },
        { cat: 'Office Supplies', sub: 'Paper & Binders', basePrice: 28 },
        { cat: 'Furniture', sub: 'Ergonomic Chairs', basePrice: 310 },
        { cat: 'Furniture', sub: 'Standing Desks', basePrice: 540 },
      ];
      const segments = ['Consumer', 'Corporate', 'Home Office'];

      for (let i = 1; i <= 180; i++) {
        const month = ((i - 1) % 12) + 1;
        const day = ((i * 3) % 27) + 1;
        const dateStr = `2025-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const region = regions[i % regions.length];
        const prod = categories[i % categories.length];
        const seg = segments[i % segments.length];
        const units = (i % 7) + 1;
        const price = Number((prod.basePrice * (0.9 + ((i * 17) % 25) / 100)).toFixed(2));
        const discount = i % 5 === 0 ? 0.2 : i % 3 === 0 ? 0.1 : 0;
        const shipping = Number((8 + units * 3.5 + (i % 9)).toFixed(2));
        const revenue = Number((units * price * (1 - discount)).toFixed(2));
        const margin = prod.cat === 'Technology' ? 0.24 : prod.cat === 'Office Supplies' ? 0.34 : 0.18;
        const profit = Number((revenue * (margin - discount * 0.7) - shipping * 0.35).toFixed(2));
        const returned = discount >= 0.2 && i % 4 === 0 ? 'Yes' : 'No';
        const missingDiscount = i % 29 === 0 ? '' : String(discount);
        const missingShipping = i % 37 === 0 ? '' : String(shipping);
        const regionFormatted = i % 41 === 0 ? region.toLowerCase() : region;

        lines.push(
          `ORD-${1000 + i},${dateStr},${regionFormatted},${prod.cat},${prod.sub},${seg},${units},${price},${missingDiscount},${missingShipping},${revenue},${profit},${returned}`
        );
      }
      // Add 2 realistic duplicate rows to demonstrate duplicate detection
      lines.push(lines[5]);
      lines.push(lines[12]);
      return lines.join('\n');
    },
  },
  {
    id: 'telecom_churn',
    title: 'Telecom Customer Churn',
    fileName: 'telecom_customer_churn.csv',
    description: 'Subscriber tenure, contract type, monthly charges, support tickets, and churn status.',
    generateCsv: () => {
      const lines = [
        'Customer_ID,Tenure_Months,Contract_Type,Internet_Service,Monthly_Charges,Total_Charges,Support_Tickets,Auto_Pay,Satisfaction_Score,Churn',
      ];
      const contracts = ['Month-to-Month', 'One Year', 'Two Year'];
      const internet = ['Fiber Optic', 'DSL', 'No Internet'];

      for (let i = 1; i <= 160; i++) {
        const contract = contracts[i % contracts.length];
        const net = internet[i % internet.length];
        const tenure =
          contract === 'Month-to-Month' ? (i % 18) + 1 : contract === 'One Year' ? 12 + (i % 36) : 24 + (i % 48);
        const monthly =
          net === 'Fiber Optic'
            ? Number((78 + (i % 35)).toFixed(2))
            : net === 'DSL'
              ? Number((48 + (i % 20)).toFixed(2))
              : Number((22 + (i % 10)).toFixed(2));
        const total = i % 23 === 0 ? '' : Number((tenure * monthly * 0.98).toFixed(2));
        const tickets = contract === 'Month-to-Month' && net === 'Fiber Optic' ? (i % 6) + 1 : i % 3;
        const autoPay = i % 2 === 0 ? 'Yes' : 'No';
        const satisfaction = Math.max(1, Math.min(5, 5 - Math.floor(tickets / 2) - (contract === 'Month-to-Month' ? 1 : 0)));
        const churn =
          (contract === 'Month-to-Month' && tickets >= 3) || (satisfaction <= 2 && tenure < 10)
            ? 'Yes'
            : 'No';

        lines.push(
          `CUST-${5000 + i},${tenure},${contract},${net},${monthly},${total},${tickets},${autoPay},${satisfaction},${churn}`
        );
      }
      return lines.join('\n');
    },
  },
  {
    id: 'housing_pricing',
    title: 'Residential Real Estate',
    fileName: 'residential_housing_listings.csv',
    description: 'Property features (area, bedrooms, age, neighborhood, transit distance) and sale price.',
    generateCsv: () => {
      const lines = [
        'Property_ID,Neighborhood,Square_Feet,Bedrooms,Bathrooms,Year_Built,Lot_Size_SqFt,Distance_To_Transit_Km,Has_Garage,Condition_Rating,Sale_Price_USD',
      ];
      const hoods = ['Downtown', 'Oakridge', 'Lakeside', 'Westview', 'Cedar Park'];
      const hoodMult: Record<string, number> = {
        Downtown: 340,
        Lakeside: 310,
        Oakridge: 255,
        Westview: 230,
        'Cedar Park': 210,
      };

      for (let i = 1; i <= 150; i++) {
        const hood = hoods[i % hoods.length];
        const sqft = 950 + ((i * 97) % 2400);
        const beds = Math.max(1, Math.min(5, Math.round(sqft / 650)));
        const baths = Math.max(1, Number((beds * 0.75).toFixed(1)));
        const yearBuilt = 1975 + ((i * 3) % 50);
        const lotSize = i % 19 === 0 ? '' : 2500 + ((i * 311) % 7500);
        const transitKm = Number((0.4 + ((i * 13) % 65) / 10).toFixed(1));
        const garage = sqft > 1400 ? 'Yes' : 'No';
        const cond = ((i + 2) % 5) + 1;
        // Occasional outlier mansion
        const isOutlier = i === 42 || i === 117;
        const finalSqft = isOutlier ? 5800 : sqft;
        const price = Math.round(
          finalSqft * hoodMult[hood] + cond * 14000 - transitKm * 6500 + (garage === 'Yes' ? 18000 : 0)
        );

        lines.push(
          `PROP-${200 + i},${hood},${finalSqft},${beds},${baths},${yearBuilt},${lotSize},${transitKm},${garage},${cond},${price}`
        );
      }
      return lines.join('\n');
    },
  },
];
