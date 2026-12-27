/**
 * Static centroid lookup for City of Toronto Forward Sortation Areas (FSAs, M1B–M9W).
 * Enables 100% offline/static client-side postal-code distance sorting with zero API keys.
 */

export interface FsaInfo {
  lat: number;
  lng: number;
  area: string;
}

export const TORONTO_FSA: Record<string, FsaInfo> = {
  // Scarborough (M1)
  M1B: { lat: 43.8067, lng: -79.1944, area: 'Malvern / Rouge' },
  M1C: { lat: 43.7845, lng: -79.1605, area: 'Highland Creek / Port Union' },
  M1E: { lat: 43.7636, lng: -79.1887, area: 'Guildwood / Morningside / West Hill' },
  M1G: { lat: 43.7710, lng: -79.2169, area: 'Woburn' },
  M1H: { lat: 43.7731, lng: -79.2395, area: 'Cedarbrae' },
  M1J: { lat: 43.7447, lng: -79.2395, area: 'Scarborough Village' },
  M1K: { lat: 43.7279, lng: -79.2620, area: 'Kennedy Park / Ionview' },
  M1L: { lat: 43.7111, lng: -79.2846, area: 'Golden Mile / Clairlea / Oakridge' },
  M1M: { lat: 43.7163, lng: -79.2395, area: 'Cliffside / Cliffcrest' },
  M1N: { lat: 43.6927, lng: -79.2648, area: 'Birch Cliff' },
  M1P: { lat: 43.7574, lng: -79.2733, area: 'Dorset Park / Wexford Heights' },
  M1R: { lat: 43.7501, lng: -79.2958, area: 'Wexford / Maryvale' },
  M1S: { lat: 43.7942, lng: -79.2620, area: 'Agincourt' },
  M1T: { lat: 43.7816, lng: -79.3043, area: "Tam O'Shanter / Sullivan" },
  M1V: { lat: 43.8153, lng: -79.2846, area: 'Milliken / Agincourt North' },
  M1W: { lat: 43.7995, lng: -79.3184, area: "L'Amoreaux West" },
  M1X: { lat: 43.8361, lng: -79.2056, area: 'Upper Rouge' },

  // North York (M2, M3)
  M2H: { lat: 43.8038, lng: -79.3635, area: 'Hillcrest Village' },
  M2J: { lat: 43.7785, lng: -79.3466, area: 'Fairview / Henry Farm / Oriole' },
  M2K: { lat: 43.7869, lng: -79.3860, area: 'Bayview Village' },
  M2L: { lat: 43.7575, lng: -79.3747, area: 'York Mills / Silver Hills' },
  M2M: { lat: 43.7891, lng: -79.4085, area: 'Willowdale / Newtonbrook' },
  M2N: { lat: 43.7701, lng: -79.4085, area: 'Willowdale South' },
  M2P: { lat: 43.7528, lng: -79.4000, area: 'York Mills West' },
  M2R: { lat: 43.7827, lng: -79.4423, area: 'Willowdale West' },
  M3A: { lat: 43.7533, lng: -79.3297, area: 'Parkwoods' },
  M3B: { lat: 43.7459, lng: -79.3522, area: 'Don Mills North' },
  M3C: { lat: 43.7259, lng: -79.3409, area: 'Don Mills South / Flemingdon Park' },
  M3H: { lat: 43.7543, lng: -79.4423, area: 'Bathurst Manor / Downsview North' },
  M3J: { lat: 43.7680, lng: -79.4873, area: 'Northwood Park / York University' },
  M3K: { lat: 43.7375, lng: -79.4648, area: 'Downsview' },
  M3L: { lat: 43.7390, lng: -79.5069, area: 'Downsview West' },
  M3M: { lat: 43.7285, lng: -79.4957, area: 'Downsview Central' },
  M3N: { lat: 43.7616, lng: -79.5210, area: 'Downsview Northwest' },

  // East York / East Toronto / Midtown (M4)
  M4A: { lat: 43.7259, lng: -79.3156, area: 'Victoria Village' },
  M4B: { lat: 43.7064, lng: -79.3099, area: 'Parkview Hill / Woodbine Gardens' },
  M4C: { lat: 43.6953, lng: -79.3184, area: 'Woodbine Heights / East York' },
  M4E: { lat: 43.6764, lng: -79.2930, area: 'The Beaches' },
  M4G: { lat: 43.7091, lng: -79.3635, area: 'Leaside' },
  M4H: { lat: 43.7054, lng: -79.3494, area: 'Thorncliffe Park' },
  M4J: { lat: 43.6853, lng: -79.3381, area: 'East York / Danforth' },
  M4K: { lat: 43.6796, lng: -79.3522, area: 'The Danforth West / Riverdale' },
  M4L: { lat: 43.6690, lng: -79.3156, area: 'India Bazaar / The Beaches West' },
  M4M: { lat: 43.6595, lng: -79.3409, area: 'Leslieville / Studio District' },
  M4N: { lat: 43.7280, lng: -79.3888, area: 'Lawrence Park' },
  M4P: { lat: 43.7128, lng: -79.3902, area: 'Davisville North' },
  M4R: { lat: 43.7154, lng: -79.4057, area: 'North Toronto West' },
  M4S: { lat: 43.7043, lng: -79.3888, area: 'Davisville' },
  M4T: { lat: 43.6896, lng: -79.3832, area: 'Moore Park / Summerhill East' },
  M4V: { lat: 43.6864, lng: -79.4000, area: 'Summerhill West / Deer Park' },
  M4W: { lat: 43.6796, lng: -79.3775, area: 'Rosedale' },
  M4X: { lat: 43.6680, lng: -79.3677, area: 'St. James Town / Cabbagetown' },
  M4Y: { lat: 43.6659, lng: -79.3832, area: 'Church and Wellesley' },

  // Downtown / Central Toronto (M5)
  M5A: { lat: 43.6543, lng: -79.3606, area: 'Regent Park / Harbourfront' },
  M5B: { lat: 43.6572, lng: -79.3789, area: 'Garden District / Ryerson' },
  M5C: { lat: 43.6515, lng: -79.3754, area: 'St. James Town' },
  M5E: { lat: 43.6448, lng: -79.3733, area: 'St. Lawrence / Berczy Park' },
  M5G: { lat: 43.6580, lng: -79.3874, area: 'Central Bay Street' },
  M5H: { lat: 43.6506, lng: -79.3846, area: 'Richmond / Adelaide / King' },
  M5J: { lat: 43.6408, lng: -79.3818, area: 'Harbourfront East / Union' },
  M5K: { lat: 43.6472, lng: -79.3816, area: 'Toronto Dominion Centre' },
  M5L: { lat: 43.6482, lng: -79.3798, area: 'Commerce Court' },
  M5M: { lat: 43.7333, lng: -79.4197, area: 'Bedford Park / Lawrence Manor East' },
  M5N: { lat: 43.7117, lng: -79.4169, area: 'Roselawn' },
  M5P: { lat: 43.6969, lng: -79.4113, area: 'Forest Hill North & West' },
  M5R: { lat: 43.6727, lng: -79.4057, area: 'The Annex / Yorkville' },
  M5S: { lat: 43.6627, lng: -79.4000, area: 'University of Toronto / Harbord' },
  M5T: { lat: 43.6532, lng: -79.4000, area: 'Kensington Market / Chinatown' },
  M5V: { lat: 43.6289, lng: -79.3944, area: 'King West / CityPlace / Harbourfront' },
  M5W: { lat: 43.6464, lng: -79.3748, area: 'Stn A / Downtown' },
  M5X: { lat: 43.6484, lng: -79.3823, area: 'First Canadian Place' },

  // West Toronto / York (M6)
  M6A: { lat: 43.7185, lng: -79.4648, area: 'Lawrence Heights / Lawrence Manor' },
  M6B: { lat: 43.7096, lng: -79.4451, area: 'Glencairn' },
  M6C: { lat: 43.6938, lng: -79.4282, area: 'Humewood-Cedarvale' },
  M6E: { lat: 43.6890, lng: -79.4535, area: 'Caledonia-Fairbanks' },
  M6G: { lat: 43.6695, lng: -79.4226, area: 'Christie' },
  M6H: { lat: 43.6690, lng: -79.4423, area: 'Dufferin / Dovercourt Village' },
  M6J: { lat: 43.6479, lng: -79.4197, area: 'Little Portugal / Trinity' },
  M6K: { lat: 43.6368, lng: -79.4282, area: 'Parkdale / Exhibition / Brockton' },
  M6L: { lat: 43.7138, lng: -79.4901, area: 'North Park / Maple Leaf Park' },
  M6M: { lat: 43.6911, lng: -79.4760, area: 'Mount Dennis / Keelesdale' },
  M6N: { lat: 43.6732, lng: -79.4873, area: 'Runnymede / The Junction North' },
  M6P: { lat: 43.6616, lng: -79.4648, area: 'High Park / The Junction South' },
  M6R: { lat: 43.6490, lng: -79.4563, area: 'Parkdale / Roncesvalles' },
  M6S: { lat: 43.6516, lng: -79.4844, area: 'Runnymede / Swansea' },

  // Etobicoke (M8, M9)
  M8V: { lat: 43.6056, lng: -79.5013, area: 'New Toronto / Mimico South' },
  M8W: { lat: 43.6024, lng: -79.5435, area: 'Alderwood / Long Branch' },
  M8X: { lat: 43.6537, lng: -79.5069, area: 'The Kingsway / Old Mill' },
  M8Y: { lat: 43.6363, lng: -79.4985, area: 'Humber Bay / Mimico NE' },
  M8Z: { lat: 43.6288, lng: -79.5210, area: 'Mimico NW / Queensway West' },
  M9A: { lat: 43.6679, lng: -79.5322, area: 'Islington Avenue' },
  M9B: { lat: 43.6509, lng: -79.5547, area: 'West Deane Park / Islington' },
  M9C: { lat: 43.6435, lng: -79.5772, area: 'Eringate / Bloordale Gardens / Markland Wood' },
  M9L: { lat: 43.7563, lng: -79.5660, area: 'Humber Summit' },
  M9M: { lat: 43.7248, lng: -79.5322, area: 'Humberlea / Emery' },
  M9N: { lat: 43.7069, lng: -79.5182, area: 'Weston' },
  M9P: { lat: 43.6963, lng: -79.5322, area: 'Westmount' },
  M9R: { lat: 43.6889, lng: -79.5547, area: 'Kingsview Village / Richview' },
  M9V: { lat: 43.7394, lng: -79.5884, area: 'Rexdale / Mount Olive / Thistletown' },
  M9W: { lat: 43.7067, lng: -79.5941, area: 'Rexdale / West Humber' },
};

export function lookupTorontoPostalCode(input: string): { fsa: string; info: FsaInfo } | null {
  const cleaned = input.trim().toUpperCase().replace(/\s+/g, '');
  if (cleaned.length < 3) return null;
  const fsa = cleaned.slice(0, 3);
  if (!/^M[0-9][A-Z]$/.test(fsa)) return null;
  const info = TORONTO_FSA[fsa];
  if (!info) return null;
  return { fsa, info };
}
