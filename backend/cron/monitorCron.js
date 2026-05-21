import cron from 'node-cron';
import Api from '../models/Api.js';
import { monitorApi } from '../services/monitorService.js';
import { generateWeeklyReport } from '../utils/advancedAI.js';

const activeJobs = new Map();

export const startMonitoringJob = (api) => {
  if (activeJobs.has(api._id.toString())) {
    activeJobs.get(api._id.toString()).stop();
  }

  const intervalSeconds = Math.max(api.interval || 30, 10);
  const cronExpr = `*/${intervalSeconds} * * * * *`;

  const job = cron.schedule(cronExpr, async () => {
    try {
      const freshApi = await Api.findById(api._id);
      if (freshApi && freshApi.active) await monitorApi(freshApi);
    } catch (err) {
      console.error(`Monitor error for ${api.name}:`, err.message);
    }
  });

  activeJobs.set(api._id.toString(), job);
  console.log(`Monitoring started: ${api.name} every ${intervalSeconds}s`);
};

export const stopMonitoringJob = (apiId) => {
  const id = apiId.toString();
  if (activeJobs.has(id)) {
    activeJobs.get(id).stop();
    activeJobs.delete(id);
    console.log(`Monitoring stopped for API: ${id}`);
  }
};

export const initAllMonitoringJobs = async () => {
  const apis = await Api.find({ active: true });
  apis.forEach(api => startMonitoringJob(api));
  console.log(`Initialized monitoring for ${apis.length} APIs`);

  // Weekly report every Monday at 8am
  cron.schedule('0 8 * * 1', async () => {
    console.log('Generating weekly AI report...');
    await generateWeeklyReport();
  });
};
