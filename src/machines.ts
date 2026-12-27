export type Machine = {
  id: string;
  name: string;
  year: string;
  role: string;
  text: string;
  links?: { label: string; href: string }[];
  colour: string;
  /** Height in rack units. */
  units: 1 | 2;
};

/** Top of the rack first. */
export const machines: Machine[] = [
  {
    id: "sublime-text", name: "Sublime Text", year: "2026", colour: "#ff9ecb", units: 1,
    role: "Active developer and contributor",
    text: "I created LSP-bitbake, now part of the sublimelsp organisation, and contribute to LSP and Package Control.",
    links: [
      { label: "LSP-bitbake", href: "https://github.com/sublimelsp/LSP-bitbake" },
      ...[["UndoTree"], ["Harpoon"], ["Breadcrumb", "LSP-addon-breadcrumb"], ["WhereAmI"], ["Sonokai"]].map(
        ([label, name = label]) => ({ label, href: `https://packages.sublimetext.io/packages/${name}` }),
      ),
    ],
  },
  {
    id: "analog-way", name: "Analog Way", year: "2024", colour: "#ffd23f", units: 2,
    role: "SRE / DevOps engineer, 2024 to now",
    text: "I build and run an on-prem cloud on Proxmox: Kubernetes, storage, network and GitLab CI for several teams.",
  },
  {
    id: "agilebio", name: "AgileBio", year: "2022", colour: "#8fd3ff", units: 2,
    role: "SRE / DevOps engineer, 2022 to 2024",
    text: "As a team of one, I moved the platform from Proxmox to AWS and Kubernetes.",
  },
  {
    id: "toulouse", name: "Toulouse", year: "2022", colour: "#ffffff", units: 1,
    role: "Systems research, 2022",
    text: "I modified the Linux kernel to migrate workloads between Xen and KVM.",
  },
  {
    id: "limoges", name: "Limoges", year: "2020", colour: "#c3b5ff", units: 1,
    role: "MSc, 2020 to 2022",
    text: "Information security and cryptography at the University of Limoges, after a bachelor’s degree in Hanoi.",
  },
  {
    id: "vmodev", name: "Vmodev", year: "2019", colour: "#8ee6b0", units: 1,
    role: "Software developer in Hanoi, 2019 to 2020",
    text: "I built APIs with Node.js, Docker and MongoDB.",
  },
];
