# Schema annotation

Field-usage notes for this project. `rets_property` holds active listings and uses legacy RETS names (`L_*`). `california_sold` holds sold comps and uses RESO-style names (`ClosePrice`, `City`). The same idea often has a different column name in each table.

## rets_property

Weeks 3 and 4 filter active listings with these columns. Week 5 counts active rows for months of supply. Week 6 reads the same rows to build the Irvine embedding index.

| Column | Used as | Where |
|--------|---------|--------|
| `L_Status` | Keep `Active` only | Weeks 3, 4, 5, 6 |
| `L_City` | City filter | Weeks 3, 4, 5, 6 |
| `L_SystemPrice` | List price. Filter `<=` budget | Weeks 3, 4, 6, 7 |
| `L_Keyword2` | Bedroom count. Filter `>=` | Weeks 3, 4, 6, 7 |
| `LM_Dec_3` | Bathroom count. Filter `>=` | Weeks 3, 4, 6 |
| `LM_Int2_3` | Living area in sqft. Filter `>=` | Weeks 3, 4, 6, 7 |
| `L_Type_` | Property type, such as `Condominium` | Weeks 3, 4, 6 |
| `PoolPrivateYN` | Pool flag. This data uses `"1"` | Weeks 2, 3, 4 |
| `ViewYN` | View flag. This data uses `"1"` | Weeks 3, 4 |
| `AssociationFee` | HOA fee. Filter `<=` | Weeks 3, 4 |

These columns are returned on a listing card or stored in the embedding index. They are not search filters.

| Column | Used as |
|--------|---------|
| `L_ListingID` | Listing id |
| `L_DisplayId` | Display id on the card |
| `L_Address` | Street address |
| `L_Zip` | ZIP code |
| `LMD_MP_Latitude`, `LMD_MP_Longitude` | Map point |
| `YearBuilt` | Year built. Included in the Week 6 embedding text |
| `DaysOnMarket` | Days the active listing has been on market |
| `FireplaceYN` | Fireplace flag on the card |
| `PhotoCount` | Photo count |
| `L_Remarks` | Public remarks. Week 6 embeds this text |
| `LA1_UserFirstName`, `LA1_UserLastName` | Listing agent |
| `LO1_OrganizationName` | Listing office |

Week 7 does not run a new listing query. It scores the saved Week 6 rows on price, beds, city, and sqft, then checks that price against `california_sold`.

## california_sold

Weeks 5, 7, and 11 aggregate sold comps with these columns. Market stats and the weekly email keep `PropertyType = 'Residential'`, `ClosePrice > 0`, and `LivingArea > 0`.

| Column | Used as | Where |
|--------|---------|--------|
| `City` | City filter | Weeks 3, 5, 7, 11 |
| `PropertyType` | Keep `Residential` | Weeks 3, 5, 7, 11 |
| `CloseDate` | Sale date. Last 12 months for market stats, last 6 months for the Week 7 price check, latest 7 days for the Week 11 email | Weeks 3, 5, 7, 11 |
| `ClosePrice` | Sale price. Median, average, and price per sqft | Weeks 3, 5, 7, 11 |
| `ListPrice` | List price at sale. List-to-close is `ClosePrice / ListPrice` | Weeks 5, 11 |
| `LivingArea` | Sqft. Price per sqft, and the Week 7 size band of ±20% | Weeks 5, 7, 11 |
| `DaysOnMarket` | Days on market for the sold home | Weeks 3, 5, 11 |

Week 3 also returns these columns on a sold-comp card. Later weeks do not aggregate them.

| Column | Used as |
|--------|---------|
| `ListingKey` | Sold-row id |
| `UnparsedAddress` | Street address |
| `OriginalListPrice` | First list price |
| `BedroomsTotal` | Bedroom count |
| `BathroomsTotalInteger` | Bathroom count |
| `PropertySubType` | More specific type, when present |
| `YearBuilt` | Year built |
| `ListAgentFullName` | Listing agent |
| `ListOfficeName` | Listing office |
| `BuyerOfficeName` | Buyer office |

## Names for the same idea

| Idea | Active listing (`rets_property`) | Sold comp (`california_sold`) |
|------|----------------------------------|-------------------------------|
| Price | `L_SystemPrice` | `ClosePrice` (sale) and `ListPrice` (asking) |
| City | `L_City` | `City` |
| Beds | `L_Keyword2` | `BedroomsTotal` |
| Baths | `LM_Dec_3` | `BathroomsTotalInteger` |
| Sqft | `LM_Int2_3` | `LivingArea` |
| Type | `L_Type_` | `PropertyType`, `PropertySubType` |
| Days on market | `DaysOnMarket` | `DaysOnMarket` |
| Address | `L_Address` | `UnparsedAddress` |
