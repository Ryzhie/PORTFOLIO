export const siteConfig = {
  name: "RYZHE",
  pronunciation: "rise",
  owner: "Rishi Patel",
  tagline: "Curiosity across disciplines, documented as it evolves.",
  location: "United Kingdom",
  stage: "Year 12 student, Sixth Form",
  // Three destinations. The wordmark carries the index; the CV is the record.
  nav: [
    { href: "/projects", label: "Projects" },
    { href: "/writing", label: "Writing" },
    { href: "/profile", label: "CV" },
  ],
  // The complete map, kept in the footer where an index belongs.
  allPages: [
    { href: "/", label: "Home" },
    { href: "/projects", label: "Projects" },
    { href: "/writing", label: "Writing" },
    { href: "/profile", label: "CV" },
    { href: "/about", label: "About RYZHE" },
  ],
  links: [
    {
      label: "Email",
      value: "ryzhe.the.one@gmail.com",
      href: "mailto:ryzhe.the.one@gmail.com",
      verified: true,
    },
    {
      label: "GitHub",
      value: "github.com/Ryzhie",
      href: "https://github.com/Ryzhie",
      verified: true,
    },
    {
      label: "LinkedIn",
      value: "linkedin.com/in/rishi-p-b886333ab",
      href: "https://www.linkedin.com/in/rishi-p-b886333ab",
      verified: true,
    },
    {
      label: "Medium",
      value: "medium.com/@ryzhe",
      href: "https://medium.com/@ryzhe",
      verified: true,
    },
  ],
} as const;
