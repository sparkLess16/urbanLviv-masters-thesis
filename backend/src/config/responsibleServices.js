const HOUSING_DEPARTMENT = {
  name: "Department of Housing and Infrastructure, Lviv City Council",
  name_uk:
    "Департамент житлового господарства та інфраструктури Львівської міської ради",
};

export const RESPONSIBLE_SERVICES = {
  roads: { default: HOUSING_DEPARTMENT, byDistrict: {} },
  lighting: {
    default: { name: "Lvivsvitlo", name_uk: "ЛКП «Львівсвітло»" },
    byDistrict: {},
  },
  garbage: { default: HOUSING_DEPARTMENT, byDistrict: {} },
  transport: {
    default: { name: "Lvivelectrotrans", name_uk: "ЛКП «Львівелектротранс»" },
    byDistrict: {},
  },
  parks: {
    default: { name: "Zelenyi Lviv", name_uk: "ЛКП «Зелений Львів»" },
    byDistrict: {},
  },
  buildings: {
    default: {
      name: "Building manager (ЛКП or ОСББ, determined by address)",
      name_uk: "Управитель будинку (ЛКП або ОСББ, залежно від адреси)",
    },
    byDistrict: {},
  },
  other: {
    default: { name: "City administration", name_uk: "Міська адміністрація" },
    byDistrict: {},
  },
};

export const FALLBACK_SERVICE = RESPONSIBLE_SERVICES.other.default;

export const resolveResponsibleServiceInfo = (cluster) => {
  const entry = RESPONSIBLE_SERVICES[cluster?.type_id];
  if (!entry) return FALLBACK_SERVICE;
  return entry.byDistrict[cluster.district_id] ?? entry.default;
};

export const resolveResponsibleService = (cluster) =>
  resolveResponsibleServiceInfo(cluster).name;
