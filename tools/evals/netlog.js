// Requests since the page loaded whose URL mentions data (resource timing): what does a subgrid call?
module.exports = (page) => page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((u) => /api\/data|batch|AppWebServices|Organization\.svc|RetrieveMultiple|fetchXml|nursedocument/i.test(u)).slice(-25).map((u) => u.replace(/^https?:\/\/[^/]+/, '').slice(0, 230)));
