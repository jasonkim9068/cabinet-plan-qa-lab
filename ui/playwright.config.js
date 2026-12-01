import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests', reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://127.0.0.1:5186',trace:'retain-on-failure',video:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:{command:'dotnet run --project ../CabinetPlanQALab.csproj --urls http://127.0.0.1:5186',url:'http://127.0.0.1:5186/api/health',reuseExistingServer:!process.env.CI,timeout:60000}
});