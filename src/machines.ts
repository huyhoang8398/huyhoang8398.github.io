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
    id: "sublime-text", name: "Sublime Text", year: "2026", colour: "#b8ff3d", units: 1,
    role: "Active maintainer",
    text: "I’m an active maintainer in the Sublime Text organization and community.",
    links: [
      { label: "LSP-bitbake", href: "https://github.com/sublimelsp/LSP-bitbake" },
      ...[["UndoTree"], ["Harpoon"], ["Breadcrumb", "LSP-addon-breadcrumb"], ["WhereAmI"], ["Sonokai"]].map(
        ([label, name = label]) => ({ label, href: `https://packages.sublimetext.io/packages/${name}` }),
      ),
    ],
  },
  {
    id: "analog-way", name: "Analog Way", year: "2024", colour: "#00ff66", units: 2,
    role: "SRE / DevOps engineer, 2024 to now",
    text: "I build and run an on-prem cloud on Proxmox: Kubernetes, storage, network and GitLab CI for several teams.",
  },
  {
    id: "agilebio", name: "AgileBio", year: "2022", colour: "#2dffc4", units: 2,
    role: "SRE / DevOps engineer, 2022 to 2024",
    text: "As a team of one, I moved the platform from Proxmox to AWS and Kubernetes.",
  },
  {
    id: "toulouse", name: "Toulouse", year: "2022", colour: "#e6fff0", units: 1,
    role: "Systems research, 2022",
    text: "I modified the Linux kernel to migrate workloads between Xen and KVM.",
  },
  {
    id: "limoges", name: "Limoges", year: "2020", colour: "#7dff9b", units: 1,
    role: "MSc, 2020 to 2022",
    text: "Information security and cryptography at the University of Limoges, after a bachelor’s degree in Hanoi.",
  },
  {
    id: "vmodev", name: "Vmodev", year: "2019", colour: "#2fd672", units: 1,
    role: "Software developer in Hanoi, 2019 to 2020",
    text: "I built APIs with Node.js, Docker and MongoDB.",
  },
];
