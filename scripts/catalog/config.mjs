// Our categories (with original SEO copy), Icecat → ours mapping, and crawl seeds.
// Add a model to SEEDS and re-run collect.mjs to grow the catalogue.

export const CATEGORIES = [
  {
    slug: "laptops",
    name: "Laptops",
    description: "Business and everyday laptops from Dell, HP, Lenovo and more, with warranty.",
    intro:
      "Business laptops for offices, schools and enterprises across Pakistan. We supply Dell Latitude, HP ProBook and EliteBook, Lenovo ThinkPad and more, in single units or bulk orders, with genuine warranty and fast delivery to Islamabad, Rawalpindi and nationwide.",
  },
  {
    slug: "desktops",
    name: "Desktops & All-in-Ones",
    description: "Office desktops, mini PCs, workstations and all-in-one computers.",
    intro:
      "Reliable office desktops, compact mini PCs, all-in-ones and workstations for every team size. Ask for configuration options, Windows licensing and bulk pricing for full office roll-outs.",
  },
  {
    slug: "monitors",
    name: "Monitors",
    description: "Full HD, QHD and 4K monitors for offices, design and trading desks.",
    intro:
      "From 22-inch office screens to 27-inch QHD and 4K professional monitors with USB-C. Height-adjustable, flicker-free displays that keep teams productive all day.",
  },
  {
    slug: "networking",
    name: "Networking",
    description: "Switches, Wi-Fi access points, routers and network accessories.",
    intro:
      "Network switch and Wi-Fi supplier in Pakistan: unmanaged and managed switches, PoE switches, ceiling access points and routers for offices, hotels, schools and warehouses. We help size the network and supply cabling and racks.",
  },
  {
    slug: "cctv-biometrics",
    name: "CCTV & Security",
    description: "IP cameras, NVRs and access-control equipment.",
    intro:
      "IP cameras, network video recorders and access-control devices for offices, shops and factories, with remote viewing on mobile. Ask us for a site survey and a complete camera package.",
  },
  {
    slug: "printers",
    name: "Printers & Scanners",
    description: "Laser, ink-tank and multifunction printers and document scanners.",
    intro:
      "Mono and colour laser printers, ink-tank printers with low running cost, multifunction copiers and document scanners for every office size. Toner and ink available for all models we sell.",
  },
  {
    slug: "toners-ink",
    name: "Toner & Ink",
    description: "Genuine toner cartridges, ink bottles and printer supplies.",
    intro:
      "Genuine HP, Epson and other toner cartridges and ink bottles. Order in bulk for your office printers and get the latest price on WhatsApp.",
  },
  {
    slug: "storage",
    name: "Storage & Memory",
    description: "SSDs, hard drives, USB flash drives, memory and NAS.",
    intro:
      "Internal SATA and NVMe SSDs, desktop and NAS hard drives, external drives, USB flash drives and memory upgrades from Samsung, Kingston, Seagate and more.",
  },
  {
    slug: "ups-power",
    name: "UPS & Power",
    description: "Line-interactive and online UPS units and power protection.",
    intro:
      "UPS units that keep computers, servers and network equipment running through load-shedding and voltage swings, from small desktop UPS to online rack units.",
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Keyboards, mice, headsets, webcams, docks and laptop bags.",
    intro:
      "Keyboards, mice, headsets, webcams, docking stations, laptop bags and other everyday accessories for offices, in single units or bulk.",
  },
];

/** Icecat category name → our slug. Anything not listed is ignored. */
export const ICECAT_TO_OURS = {
  Laptops: "laptops",
  Notebooks: "laptops",
  "PCs/Workstations": "desktops",
  "All-in-One PCs/Workstations": "desktops",
  "Thin clients": "desktops",
  "Computer Monitors": "monitors",
  "Network Switches": "networking",
  "Wireless Access Points": "networking",
  "Wireless Routers": "networking",
  Routers: "networking",
  "WLAN access points": "networking",
  "Network Extenders": "networking",
  "Security Cameras": "cctv-biometrics",
  "IP security cameras": "cctv-biometrics",
  "Network Video Recorders (NVR)": "cctv-biometrics",
  "Laser Printers": "printers",
  "Inkjet Printers": "printers",
  "Multifunction Printers": "printers",
  Scanners: "printers",
  "Toner Cartridges": "toners-ink",
  "Ink Cartridges": "toners-ink",
  "Printer Ink Refills": "toners-ink",
  "Internal Solid State Drives": "storage",
  "Internal Hard Drives": "storage",
  "External Hard Drives": "storage",
  "External Solid State Drives": "storage",
  "USB Flash Drives": "storage",
  "Memory Modules": "storage",
  "NAS & Storage Servers": "storage",
  "Uninterruptible Power Supplies (UPSs)": "ups-power",
  Keyboards: "accessories",
  Mice: "accessories",
  "Headphones & Headsets": "accessories",
  Webcams: "accessories",
  "Notebook Cases": "accessories",
  "Notebook Docks & Port Replicators": "accessories",
  "Mouse Pads": "accessories",
};

/** Verified starting points per category (Brand, manufacturer part number). */
export const SEEDS = {
  laptops: [["Dell", "N017L544014EMEA_VP"]],
  desktops: [],
  monitors: [["Dell", "P2422H"], ["Dell", "SE2422H"], ["Dell", "U2723QE"], ["Acer", "UM.QX2EE.E01"]],
  networking: [
    ...["TL-SG1016D", "TL-SG108", "TL-SG3428", "TL-SF1008D", "EAP225", "TL-SG105", "TL-SG1024D", "EAP245", "EAP110", "TL-SG2210P",
      "TL-SG1008P", "TL-WR841N", "TL-SG1005D", "TL-SG1008D", "TL-SG1016PE", "TL-SG1218MPE", "TL-SG2008P", "TL-SG2428P", "TL-SG3210",
      "TL-SX3008F", "EAP610", "EAP650", "EAP670", "EAP115", "EAP225-Outdoor", "TL-WR940N", "TL-WA850RE", "ER605", "ER7206",
      "TL-SG1210P", "TL-SG3452", "TL-SG3428MP", "EAP615-Wall", "TL-SG105E", "TL-SG108E", "TL-SG116", "TL-SF1016D", "TL-SF1024D"].map((c) => ["TP-Link", c]),
    ...["DGS-1016D", "DGS-1008A", "DES-1016D", "DGS-1210-28", "DGS-1100-08V2", "DGS-1100-24V2", "DES-1008C", "DGS-1024C", "DGS-1210-10P", "DGS-1210-52"].map((c) => ["D-Link", c]),
  ],
  "cctv-biometrics": [
    "VIGI C340(4mm)", "VIGI C440(4mm)", "VIGI NVR1008H", "VIGI C540(4mm)", "VIGI C240(4mm)", "VIGI C230(4mm)", "VIGI C300HP-4",
    "VIGI C320I(4mm)", "VIGI C330I(4mm)", "VIGI C400HP-4", "VIGI NVR1004H-4P", "VIGI NVR2016H", "VIGI NVR1016H", "VIGI C540-W(4mm)",
    "Tapo C200", "TAPO C200", "Tapo C210", "TAPO C210", "Tapo C310", "TAPO C310", "Tapo C320WS", "TAPO C320WS", "Tapo C500", "TAPO C500",
  ].map((c) => ["TP-Link", c]),
  printers: [["HP", "W1A53A"], ["Epson", "C11CJ67403"], ["Epson", "C11CJ68404"], ["Epson", "C11CJ69401"], ["HP", "4ZB82A"], ["HP", "2Z610A"]],
  "toners-ink": [
    ...["CF259A", "CE285A", "CF217A", "CF226A", "CF283A", "CF280A", "CE278A", "CB435A", "CB436A", "Q2612A", "CF230A", "W1350A", "W2030A",
      "CF410A", "CF226X", "CF259X", "W1106A", "W1500A", "CE505A", "CF287A", "W1360A", "W2410A", "CF350A", "CE310A"].map((c) => ["HP", c]),
    ...["C13T03V14A", "C13T03V24A", "C13T03V34A", "C13T03V44A", "C13T00R140", "C13T664140", "C13T00V100", "C13T00S14A"].map((c) => ["Epson", c]),
  ],
  storage: [
    ...["MZ-77E1T0BW", "MZ-V9P1T0BW", "MZ-77E500BW", "MZ-V8V1T0BW", "MZ-77E2T0BW", "MZ-77E250BW", "MZ-V9P2T0BW", "MZ-V8V500BW",
      "MZ-V9E1T0BW", "MZ-77Q1T0BW", "MU-PC1T0T/WW", "MU-PE1T0S/WW", "MZ-V8P1T0BW"].map((c) => ["Samsung", c]),
    ...["SA400S37/480G", "SA400S37/240G", "DTX/64GB", "SA400S37/960G", "SNV2S/500G", "SNV2S/1000G", "SNV3S/1000G", "DTX/32GB",
      "DTX/128GB", "KVR32N22S8/8", "KVR26N19S8/8", "SKC3000S/1024G", "KVR32S22S8/8", "KF432C16BB/8"].map((c) => ["Kingston", c]),
    ...["ST1000DM010", "ST2000DM008", "ST4000VX016", "ST1000LM035", "STKM1000400", "ST2000VN004", "ST4000DM004"].map((c) => ["Seagate", c]),
  ],
  "ups-power": ["5E650IUSB", "5E1100IUSB", "5E850IUSB", "5SC1000I", "9E1000I", "5E1500IUSB", "5E2000IUSB", "5SC1500I", "5SC750I",
    "9E2000I", "9E3000I", "5P850I", "5P1550IR", "5S700I", "5S1000I", "9SX1000I", "9SX2000I", "EL650USBFR"].map((c) => ["Eaton", c]),
  accessories: [["HP", "4CE99AA"], ["Dell", "WD19S130W"], ["Dell", "KM5221W"], ["HP", "7J4H7AA"], ["HP", "1Y4D0AA"], ["HP", "6CR73AA"]],
};
