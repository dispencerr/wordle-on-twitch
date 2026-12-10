module.exports = {
  async redirects() {
    return [
      {
        // Old links used /?channel=name; redirect to /name
        source: "/",
        has: [{ type: "query", key: "channel", value: "(?<channel>.+)" }],
        destination: "/:channel",
        permanent: true,
      },
    ];
  },
};
