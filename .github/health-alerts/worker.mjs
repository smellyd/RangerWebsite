export default {
  async fetch(request, env) {
    if (request.method !== "POST" || !env.ALERT_KEY ||
        request.headers.get("Authorization") !== "Bearer " + env.ALERT_KEY) {
      return new Response(null, { status: 403 });
    }
    const { result, run } = await request.json();
    if (!["failure", "success", "test"].includes(result) || !/^\d{1,16}$/.test(run)) {
      return new Response(null, { status: 400 });
    }

    const test = result === "test";
    const failed = result === "failure";
    const previous = await env.STATE.get("last-notified") || "success";
    if (!test && result === previous) return new Response("No change");

    const title = test ? "Delivery test" : failed ? "Health check failed" : "Recovered";
    const message = test
      ? "This is a test of the daily failure and recovery alerts. No outage is being reported."
      : failed
        ? "The daily check failed. The site may still be online. Review the run below for certificate, release, origin or redirect problems."
        : "The website passed the health check again after a failure.";
    const receipt = await env.EMAIL.send({
      from: { email: "monitor@alerts.rangergasco.com", name: "Ranger Website Monitor" },
      to: env.RECIPIENT,
      subject: "[rangergasco.com] " + title,
      text: message + "\n\nhttps://rangergasco.com/\nhttps://github.com/smellyd/RangerWebsite/actions/runs/" + run
    });
    if (!test) await env.STATE.put("last-notified", result);
    return new Response(test ? receipt.messageId : "Notification accepted");
  }
};
