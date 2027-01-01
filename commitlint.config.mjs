const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // Enforce Chris Beams' 50/72 rule alongside Conventional Commits.
    "header-max-length": [2, "always", 50],
    "subject-full-stop": [2, "never", "."],
    "body-leading-blank": [2, "always"],
    "body-max-line-length": [2, "always", 72],
    "footer-leading-blank": [2, "always"],
    "footer-max-line-length": [2, "always", 72],
  },
};

export default config;
