// @ts-check
import { test, request, chromium, devices } from '@playwright/test';
import { randomUUID } from 'crypto';
const { JSDOM } = require("jsdom");
const { Transform } = require('stream');
const { execSync } = require('child_process');
const { Jimp } = require('jimp');
const fs = require('fs');
const readline = require('readline');
const path = require('path');
const AdmZip = require('adm-zip');
const util = require('util');
const readFile = util.promisify(fs.readFile);
const zlib = require('zlib');
const GIFEncoder = require('gif-encoder-2')
const https = require('https');

//constantes
let pag = undefined;
let basePath = "";
let currentPath = "";
let screenshotPromise = Promise.resolve();
const el0 = "mylhordes";
//myhordes0
const el1 = "f6e1a8350911";
const actions = {
	"/jx/ghost/welcome": joinToTown,
	"/jx/town/dashboard": playInTown,
	"/jx/beyond/desert/cached": playInDeserted,
	"/jx/game/jobcenter": selectJob,
	"/jx/soul/welcomeToNowhere": acceptDead
};
const actionsPlayTown = {
	1: startPlayTown,
	2: betweenSafeDays,
	3: betweenSafeDays,
	4: betweenSafeDays,
	5: betweenSafeDays,
	6: betweenSafeDays,
	7: betweenSafeDays,
}
let idPlayerInv = undefined;
const constFile = path.join(".", "tests", "constants");
const lastWordsFile = path.join(constFile, "lastWords.json");
let lastWords = {};
const baseFiles = path.join(".", "tests", "bitacora");
const nameFile_lastDataSaved = path.join(baseFiles, ".last.json");
let lastDataSaved = {};
let dataSaved = {};
let nameFile_dataSaved = baseFiles;
let gestHorderData = {};
let externalTools = false;
let countMainInvocation = 0;
let uniqueProfile;
let weaponListData = {};
let items = {};
let browsergest;
const botToken = "8571353822:AAH1avvfeURxxlx0ow2E5dpBorv0aq9mqrk"
const chatId  = "1975024455"
test('resetLogs', async ({ page }) => {
    test.setTimeout(60 * 60 * 1000); // 5 minutos solo para este test
	// Navegar para que el navegador obtenga la cookie de Cloudflare
	
	//await page.goto('https://gesthordes.fr/rest/v1/prototype/all');

	lastDataSaved = readJSON(nameFile_lastDataSaved);
	nameFile_dataSaved = path.join(baseFiles, lastDataSaved.idTown + ".json");
	if(Object.keys(dataSaved).length === 0){
		dataSaved = readJSON(nameFile_dataSaved);
	}
	dataSaved.log = {}
	//await sendTelegramMessage("Mensaje Enviado");

	//await createRoutes(18);
	//await getRoute(18);
	//await createRoutes(20);
	//await getRoute(20);
	//createRoutes(22);
	//await getRoute(22);
	//writeJSON(nameFile_dataSaved, dataSaved);
	//await getRoute(2);

	try {
		const gifPath = `./debug/${lastDataSaved?.idTown}.gif`;
		await createGifFromPngs('./debug', gifPath, 250);
		await sendGif(gifPath);
	} catch (exception) {
		console.log('No se pudo generar/enviar el GIF:', exception);
	}
	
});
test('UpdateWeaponData', async ({ page }) => {
	// Navegar para que el navegador obtenga la cookie de Cloudflare
	await page.goto('https://gesthordes.fr/rest/v1/prototype/all');
	
	// Intentar obtener el JSON desde dentro del navegador
	let data;
	try {
		data = await page.evaluate(async () => {
			const res = await fetch('https://gesthordes.fr/rest/v1/prototype/all', {
			headers: { "accept": "application/json" }
		});
		if (!res.ok) {
			throw new Error(`Respuesta no OK: ${res.status}`);
		}
		return res.json();
		});
	} catch (err) {
		//log('❌ No se pudo obtener JSON válido:', err.message);
		return; // salir sin hacer commit
	}

	writeJSON('./data/weapons.json', data);
});
test('GetGestHordes', async ({page}) => {
	
	lastDataSaved = readJSON(nameFile_lastDataSaved);
	const idTown = lastDataSaved.idTown;
	await page.goto('https://gesthordes.fr/news', { waitUntil: 'networkidle' });	
	const cookies = await page.context().cookies();
	//log(cookies);
	const response = await page.evaluate(async (idTown) => {
		const res = await fetch(`https://gesthordes.fr/rest/v1/carte/${idTown}`, {
			headers: {
				"accept": "application/json",
				"gh-mapid": parseInt(idTown, 10)
			}
		});
		/*
		const contentType = res.headers.get("content-type");
		let result;
		if (contentType && contentType.includes("application/json")) {
			try{
				result = await res.json();
			}catch(err){
				result = await res.text();
			}
		} else {
			result = await res.text();
		}
		return result;
		*/
		return res.json();
	}, idTown);
	//log(response);
	await page.goto(`https://gesthordes.fr/carte/${idTown}`);
	//log(response);
	//parseJsonObject(response);
	writeJSON('data/gestHordes.json', response);
});

test('myhordes', async () => { 
	test.setTimeout(250000);
	let gestHordesPromise;
	//fs.rmSync(path.join(process.env.LOCALAPPDATA, 'playwright-profiles'), { recursive: true, force: true });
	const baseDir = process.env.LOCALAPPDATA || process.env.HOME;
	uniqueProfile = path.join(baseDir, 'playwright-profiles', randomUUID());
	//const uniqueProfile = path.join(process.env.LOCALAPPDATA, 'playwright-profiles', `${randomUUID()}`);
	let browserPlay;
	let browserLogin;
	try {
		const pathToExtension = await resolveExtensionPath();
		const { defaultBrowserType: _unusedBrowserType, ...desktopEdgeDevice } =
			devices['Desktop Edge'];
		
		const desktopEdge = {
			...desktopEdgeDevice,
			channel: 'msedge',
			headless: true,
			locale: 'es-ES'
		};
		
		browserLogin = await chromium.launchPersistentContext(
			uniqueProfile,
			desktopEdge
		);

		pag = await browserLogin.newPage();
		// se dirige al sitio
		if(!(await login())){
    		throw new Error("No se logró iniciar sesión");
		}
		await new Promise(r => setTimeout(r, 2000));
		await browserLogin.close();
		browserLogin = undefined;
		browserPlay = await chromium.launchPersistentContext(uniqueProfile, {
			...desktopEdge,
			args: pathToExtension ? [
				`--disable-extensions-except=${pathToExtension}`,
				`--load-extension=${pathToExtension}`
			] : []
		});
		pag = await browserPlay.newPage();
		await goto('/jx/town/dashboard');
		await new Promise(r => setTimeout(r, 7000));
		try{
			const noInteresado = pag.getByText('No interesado');
			
			if (await noInteresado.isVisible().catch(() => false)) {
				await noInteresado.click();
				await pag.keyboard.press('Enter');
			}
		}catch(exception){
			
		}
		try {
			await updateGestHordesPromise();
		} catch (exception) {
			console.error("No se logró abrir/actualizar GestHordes:", exception.message || exception);
		}
		
		//error("Llendo a sitio MyHordes para redirigir: " + pag.url());
		//await goto('/jx/town/dashboard');
		//error("Sitio redirigido: " + pag.url());
		//await new Promise(r => setTimeout(r, 3000));
		//error("Sitio redirigido tras 3 seg: " + pag.url());
		
		if(Object.keys(weaponListData).length === 0){
			weaponListData = readJSON('data/weaponListData.json');
		}
		if(Object.keys(items).length === 0){
			items = readJSON('data/items.json');
		}
		//log(items);
		
		// inicia ejecución
		await main();
	} catch(exception){
		console.log(exception);
		await sendTelegramMessage(exception);
	} finally {
		await screenshotPromise;
		if(gestHordesPromise != undefined){
			await gestHordesPromise;
		}
		if(browserPlay){
			await browserPlay.close();
		}
		if(browserLogin){
			await browserLogin.close();
		}
		if(browsergest){
			await browsergest.close();
		}
		await new Promise(r => setTimeout(r, 1000));
		//fs.rmSync(uniqueProfile, { recursive: true, force: true });
	}
});
async function main(){
	console.error("Dirigiendo al dashboard: " + pag.url());
	await goto('/jx/town/dashboard');
	console.error("En el dashboard: " + pag.url());
	await new Promise(r => setTimeout(r, 3000));
	countMainInvocation++;
	// prevee bucles
	if(countMainInvocation > 24){
		throw new Error("Se prevee posible bucle");
	}
	// se recuperan constantes del juego e historico del pueblo
	try{
		if(Object.keys(lastDataSaved).length === 0){
			lastDataSaved = readJSON(nameFile_lastDataSaved);
			/*
			await pag.locator('img.header-directory-icon').click({ timeout: 3000 });
			await pag.locator('img[alt="Gest\'Hordes"]').click({ timeout: 3000 });
			const [newPage] = await Promise.all([
				pag.context().waitForEvent('page'),
				pag.locator('form[action="https://gesthordes.fr/login"] button[type="submit"]').click({ timeout: 3000 }),
			]);
			
			await newPage.locator('div#zoneCarte').waitFor({ state: 'visible', timeout: 2000 })
			.catch(async () => {
				const newPage2 = await newPage.context().newPage();
				await newPage2.goto(`https://gesthordes.fr/carte/${lastDataSaved.idTown}`);
				console.log("🌐 Nueva pestaña 1 abierta en: " + newPage.url());
				//await newPage.close();
				await newPage2.locator('div#zoneCarte').waitFor({ state: 'visible', timeout: 4000 })
				.catch(async () => {
					const newPage3 = await newPage2.context().newPage();
					await newPage3.goto(`https://gesthordes.fr/carte/${lastDataSaved.idTown}`);
					newPage3.on('response', async (response) => {
						try {
							const url = response.url();
							console.log(url);
							if (url.includes(`/rest/v1/carte/${lastDataSaved.idTown}` )) {
								console.log("✅ Respuesta GestHordes interceptada y guardada:", await response.json());
								//await newPage2.close();
							}
						} catch (err) {
							//console.log("❌ Error leyendo response:", err.message);
						}
					});
					console.log("🌐 Nueva pestaña 2 abierta en: " + newPage2.url());
					await newPage3.locator('div#zoneCarte').waitFor({ state: 'visible', timeout: 4000 })
					.catch(async () => {
						console.log("🌐 Nueva pestaña 3 abierta en: " + newPage3.url());
					});
					//await newPage2.close();
				});
				
			});
			*/
		}
		nameFile_dataSaved = path.join(baseFiles, lastDataSaved.idTown + ".json");
		if(Object.keys(dataSaved).length === 0){
			try{
			dataSaved = readJSON(nameFile_dataSaved);
			}catch(ex){
				dataSaved = {};
				lastDataSaved.inv = undefined;
				writeJSON(nameFile_dataSaved, dataSaved);
			}
		}
	}catch(exception){
		//console.log(exception);
		writeJSON(nameFile_lastDataSaved, lastDataSaved);
		if(Object.keys(dataSaved).length === 0){
			writeJSON(nameFile_dataSaved, {});
		}
	}finally{
		if(Object.keys(dataSaved).length != 0){
			writeJSON(nameFile_dataSaved, dataSaved);
		}
		if(Object.keys(lastDataSaved).length != 0){
			writeJSON(nameFile_lastDataSaved, lastDataSaved);
		}
	}
	// se determinan acciones a realizar según la situación actual del jugador
	try{
		gestHorderData = await getGestHordes();
		if(gestHorderData?.data?.general?.ville?.map_id != lastDataSaved?.idTown) {
			return;
		}
		await evaluateWebSite();
	}catch(exception){
		console.log(exception);
	}finally{
		writeJSON(nameFile_dataSaved, dataSaved);
	}
}

// segun el path del sitio actual realiza las asignaciones correspondientes
async function evaluateWebSite(){
	try{
		const noInteresado = pag.getByText('No interesado');
		
		if (await noInteresado.isVisible().catch(() => false)) {
			await noInteresado.click();
			await pag.keyboard.press('Enter');
		}
	}catch(exception){
		
	}
	currentPath = new URL(pag.url()).pathname;
	if (actions[currentPath]) {
		await actions[currentPath]();
	} else {
		await pag.waitForLoadState('networkidle');
		await evaluateWebSite();
	}
}

// flujo principal cuando el jugador esta en la ciudad
async function playInTown(){
	await pag.waitForSelector('#header-rucksack-items');
	// se busca el día actual y se ejecuta el proceso correspondiente
	let currentDay = parseInt((await pag.locator('span.day-number').innerText()).replace(/\D/g, ''), 10);
	if (actionsPlayTown[currentDay]) {
		await actionsPlayTown[currentDay](currentDay);
	} else {
		await defaultPlayTown(currentDay);
	}
}

async function startPlayTown(currentDay){
	await goto("/jx/town/house/dash");
	await pag.waitForSelector('#header-rucksack-items');
	
	let inv = await getInventoryIds();
	if(dataSaved[`day${currentDay}`] === undefined){
		dataSaved[`day${currentDay}`] = {};
		dataSaved[`day${currentDay}`].currentStep = 0;
		dataSaved[`day${currentDay}`].purge = false;
		dataSaved.hasUsedDrugs = false;
		
		dataSaved.heroicAction = {};
		dataSaved.heroicAction.hallazgo = true;
		dataSaved.heroicAction.retorno = true;
		dataSaved.heroicAction.golpe = true;
		dataSaved.heroicAction.pa = true;
		
		let weaponsGestHordes = await getWeaponsGestHordes();
		if(weaponsGestHordes != undefined){
			const weapons = Object.entries(weaponsGestHordes.data.items)
			.filter(([id, obj]) => obj.kill_min !== undefined && obj.kill_min !== null)
			.map(([id, obj]) => ({ id, ...obj }));
			weaponListData.weaponList = weapons.filter(obj => obj.encombrant === false);
			weaponListData.weaponHeavyList = weapons.filter(obj => obj.encombrant === true);
			writeJSON('data/weaponListData.json', weaponListData);
		}
	}
	
	const steps = [
		async () => { // vaciar inventario
			for (let item in await getBaulInventory(inv)) {
				await moveItem(inv.IdInvBau, inv.IdInvPer, item);
			}
			await dropPlayerInventory(inv);
			return true;
		},
		async () => { // intentar usar dados y cartas si existen
			await UseAndReturn(inv, await getStorageInventory(inv), 32, "133");
			await UseAndReturn(inv, await getStorageInventory(inv), 130, "134");
			return true;
		},
		async () => { // preparar objetos para la ruta
			dataSaved[`day${currentDay}`].startItems = await prepareToExplore(inv, await getStorageInventory(inv));
			return true;
		},
		async () => { // preparar objetos para la ruta
			const elemento = (await doAction('/jx/town/door', 'GET', {})).includes('door_exit_hero');
			if (elemento) {
			}else{
				await doAction("/rest/v1/game/town/core/door", "PATCH", {action: "open"});
			}
			await goto("/jx/town/house/dash");
			await pag.waitForSelector('#header-rucksack-items');
			return true;
		},
		async () => { // preparar ruta
			const foodToExplore = items.foods.find(food => food.id === dataSaved[`day${currentDay}`].startItems.idFood);
			const waterToExplore = items.waters.find(water => water.id === dataSaved[`day${currentDay}`].startItems.idWater);
			const currentPAs = await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value');
			dataSaved[`day${currentDay}`].route = await getRoute(foodToExplore.pa + waterToExplore.pa + parseInt(currentPAs, 10), dataSaved.hasUsedDrugs ? 2 : 3);
			return true;
		},
		async () => { // salir al desierto -> avance en el desierto (función playInDeserted)
			// si logró crear ruta proceder a ir al desierto, sinó ejecutar defaultPlayTown
			if(dataSaved[`day${currentDay}`].route != undefined && dataSaved[`day${currentDay}`].route.way.length != 0 
			   && dataSaved[`day${currentDay}`].route.currentPoss < dataSaved[`day${currentDay}`].route.way.length - 1){
				dataSaved[`day${currentDay}`].referenceStep = dataSaved[`day${currentDay}`].currentStep;
				// Explora el Orizonte
				if (Math.random() < 0.8) {
					await doAction("/api/town/watchtower/est", "POST", {});
				}
				// Crea Expedición
				await doAction("/api/town/planner/submit", "POST", {"data": dataSaved[`day${currentDay}`].route.way.map(({ x, y }) => [x, y]), "name": `[Mí Ruta Día ${currentDay}] :S`});
				// salir del pueblo
				const elemento = (await doAction('/jx/town/door', 'GET', {})).includes('door_exit_hero');
				if (elemento) {
					dataSaved[`day${currentDay}`].heroExit = true;
					await doAction("/rest/v1/game/town/core/door/exit/hero", "POST", {});
				}else{
					await doAction("/rest/v1/game/town/core/door/exit", "POST", {});
				}
				// refrescar
				await goto("/jx/beyond/desert/cached");
				await main();
			}else{
				// TODO: si no logró crear una ruta, entonces ejecutar jugar en ciudad
			}
			return false;
		},
		async () => { // jugar en la ciudad
			let currentPAs = parseInt(await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value'), 10);
			// intenta mejorar su casa:
			// TODO: Añadir capacidad de construir mas allá del nivel 1
			if(currentPAs > 2){
				await doAction("/api/town/house/upgrade", "POST", {});
			}
			// valida si tiene PA's, si tiene intenta aportar en contruccion
			await goBuild(currentPAs - 1)
			// valida que la puerta este
			console.log("Inicia paso de validación de puerta");
			const attackTime = (await pag.locator('.attack-time').textContent())?.trim() || '';
			if (/^~0:[0-2]\d$/.test(attackTime)) {
				const elemento = await doAction('/jx/town/door', 'GET', {});
				if (elemento) {
					if (elemento.includes("Portal abierto")) {
						// cerrar portal
						if (await closePortal().error) {
							// faltan 5 min o menos y no tiene PA, tomar lo que sea para cerrarlo
							if (/^~0:[0-2][0-9]$/.test(attackTime)) {
								const inv = await getInventoryIds();
								// usar objetos varios diarios
								await UseAndReturn(inv, await getStorageInventory(inv), 32, '133');
								await UseAndReturn(inv, await getStorageInventory(inv), 130, '134');
								// volver a intentar cerrar portal
								await closePortal();
							}
						}
					}else{
						await goBuild(parseInt(await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value'), 10))
					}
				}
			}
			//dataSaved[`day${currentDay}`].currentStep--;
			return false;
		}
	];
	try{
		for (; dataSaved[`day${currentDay}`].currentStep < steps.length; dataSaved[`day${currentDay}`].currentStep++) {
			writeJSON(nameFile_dataSaved, dataSaved);
			if(!(await steps[dataSaved[`day${currentDay}`].currentStep]())){
				break;
			}
		}
	}catch(exception){
		console.log(exception);
	}finally{
		writeJSON(nameFile_dataSaved, dataSaved);
		//TODO: ADVERTIR POR TELEGRAM QUE NO FUE POSIBLE EJECUTAR NO°_PASO
	}
}

async function betweenSafeDays(currentDay){
	await goto("/jx/town/house/dash");
	await pag.waitForSelector('#header-rucksack-items');
	
	let inv = await getInventoryIds();
	if(dataSaved[`day${currentDay}`] === undefined){
		dataSaved[`day${currentDay}`] = {};
		dataSaved[`day${currentDay}`].currentStep = 0;
		dataSaved[`day${currentDay}`].currentStep = 0;
		dataSaved[`day${currentDay}`].purge = false;
	}
	
	const steps = [
		async () => { // vaciar inventario
			for (let item in await getBaulInventory(inv)) {
				await moveItem(inv.IdInvBau, inv.IdInvPer, item);
			}
			await dropPlayerInventory(inv);
			return true;
		},
		async () => { // intentar usar dados y cartas si existen
			await UseAndReturn(inv, await getStorageInventory(inv), 32, "133");
			await UseAndReturn(inv, await getStorageInventory(inv), 130, "134");
			return true;
		},
		async () => { // preparar objetos para la ruta
			dataSaved[`day${currentDay}`].startItems = await prepareToExplore(inv, await getStorageInventory(inv));
			return true;
		},
		async () => { // preparar objetos para la ruta
			const elemento = (await doAction('/jx/town/door', 'GET', {})).includes('door_exit_hero');
			if (elemento) {
			}else{
				await doAction("/rest/v1/game/town/core/door", "PATCH", {action: "open"});
			}
			await goto("/jx/town/house/dash");
			await pag.waitForSelector('#header-rucksack-items');
			return true;
		},
		async () => { // preparar ruta
			const foodToExplore = items.foods.find(food => food.id === dataSaved[`day${currentDay}`].startItems.idFood);
			const waterToExplore = items.waters.find(water => water.id === dataSaved[`day${currentDay}`].startItems.idWater);
			const currentPAs = await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value');
			dataSaved[`day${currentDay}`].route = await getRoute(foodToExplore.pa + waterToExplore.pa + parseInt(currentPAs, 10), dataSaved.hasUsedDrugs ? 2 : 3);
			return true;
		},
		async () => { // salir al desierto -> avance en el desierto (función playInDeserted)
			// si logró crear ruta proceder a ir al desierto, sinó ejecutar defaultPlayTown
			if(dataSaved[`day${currentDay}`].route != undefined && dataSaved[`day${currentDay}`].route.way.length != 0 
			   && dataSaved[`day${currentDay}`].route.currentPoss < dataSaved[`day${currentDay}`].route.way.length - 1){
				dataSaved[`day${currentDay}`].referenceStep = dataSaved[`day${currentDay}`].currentStep;
				// Explora el Orizonte
				if (Math.random() < 0.8) {
					await doAction("/api/town/watchtower/est", "POST", {});
				}
				// Crea Expedición
				await doAction("/api/town/planner/submit", "POST", {"data": dataSaved[`day${currentDay}`].route.way.map(({ x, y }) => [x, y]), "name": `[Mí Ruta Día ${currentDay}] :S`});
				// salir del pueblo
				const elemento = (await doAction('/jx/town/door', 'GET', {})).includes('door_exit_hero');
				if (elemento) {
					dataSaved[`day${currentDay}`].heroExit = true;
					await doAction("/rest/v1/game/town/core/door/exit/hero", "POST", {});
				}else{
					await doAction("/rest/v1/game/town/core/door/exit", "POST", {});
				}
				// refrescar
				await goto("/jx/beyond/desert/cached");
				await main();
			}else{
				// TODO: si no logró crear una ruta, entonces ejecutar jugar en ciudad
			}
			return false;
		},
		async () => { // jugar en la ciudad
			let currentPAs = parseInt(await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value'), 10);
			// intenta mejorar su casa:
			// TODO: Añadir capacidad de construir mas allá del nivel 1
			if(currentPAs > 2){
				await doAction("/api/town/house/upgrade", "POST", {});
			}
			// valida si tiene PA's, si tiene intenta aportar en contruccion
			await goBuild(currentPAs - 1)
			// valida que la puerta este
			console.log("Inicia paso de validación de puerta");
			const attackTime = (await pag.locator('.attack-time').textContent())?.trim() || '';
			if (/^~0:[0-2]\d$/.test(attackTime)) {
				const elemento = await doAction('/jx/town/door', 'GET', {});
				if (elemento) {
					if (elemento.includes("Portal abierto")) {
						// cerrar portal
						if (await closePortal().error) {
							// faltan 5 min o menos y no tiene PA, tomar lo que sea para cerrarlo
							if (/^~0:[0-2][0-9]$/.test(attackTime)) {
								const inv = await getInventoryIds();
								// usar objetos varios diarios
								await UseAndReturn(inv, await getStorageInventory(inv), 32, '133');
								await UseAndReturn(inv, await getStorageInventory(inv), 130, '134');
								// volver a intentar cerrar portal
								await closePortal();
							}
						}
					}else{
						await goBuild(parseInt(await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value'), 10))
					}
				}
			}
			//dataSaved[`day${currentDay}`].currentStep--;
			return false;
		}
	];
	try{
		for (; dataSaved[`day${currentDay}`].currentStep < steps.length; dataSaved[`day${currentDay}`].currentStep++) {
			//writeJSON(nameFile_dataSaved, dataSaved);
			if(!(await steps[dataSaved[`day${currentDay}`].currentStep]())){
				break;
			}
		}
	}catch(exception){
		console.log(exception);
	}finally{
		//writeJSON(nameFile_dataSaved, dataSaved);
		//TODO: ADVERTIR POR TELEGRAM QUE NO FUE POSIBLE EJECUTAR NO°_PASO
	}
}

async function defaultPlayTown(currentDay){
	
}


// flujo principal cuando el jugador esta en el desierto
async function playInDeserted(){
	console.log("Inicia playInDeserted()");
	await pag.waitForSelector('#header-rucksack-items');
	await updateGestHordes();
	try{
		// se busca el día actual y se ejecuta el proceso correspondiente
		let currentDay = parseInt((await pag.locator('span.day-number').innerText()).replace(/\D/g, ''), 15);
		console.log(currentDay);
		if(dataSaved[`day${currentDay}`]?.camping){
			return;
		}
		const currentSaved = dataSaved[`day${currentDay}`];
		await tryFixCurrentCoordinates(currentSaved);
		//console.log(currentSaved);
		const currentPoss = currentSaved.route.way[currentSaved.route.currentPoss];
		/*
			Reglas para moverse:
				[ ] Si la zona está agotada:
					[-] Tomar objetos del suelo en base a prioridades (repetir y actualizar 3 veces)
						[ ] Abrir objetos que no requieren herramientas
						[ ] Abrir objetos que requieren herramientas
						[*] Tomar objetos pesados base a prioridad
						[*] Tomar objetos base a prioridad
					[*] Actualizar GestHordes
					[*] Moverse:
						[*] Si ya no tiene PA's:
							[*] Tomar agua primero -> Moverse
							[*] Comer primero -> Moverse
				[*] Si la zona no está agotada:
					[*] Escavar, y esperar hasta agotar
				[*] Si la zona está bajo el control de los zombies
					[*] Intentar liberar la zona antes de evaluarla y actualizar
			Reglas de combate :
				[*] Si se cuenta con objetos de combate, usarlos
				[-] Si aun se tiene poder de heroe objeto, tomar globo y usarlo
				[*] Si aun se tiene el golpe, usar golpe
				[*] Si sigue bloqueado y ya esta por terminar la noche -> intentar usar retorno del heroe o acampar y continuar ruta mañana
			
			Pasos:
				5. Si se encuentra al final de la ruta en [0,0] entrar al pueblo, sino intentar acampar
				1. Evaluar si la zona esta controlada por los zombies, si esta controlada intentar liberar y actualizar para evaluar si siguie controlada, si sigue controlada repetir 3 veces antes de alertar.
				2. Si es posible escavar se intentará recolectar recursos antes de moverse.
				3. Al moverse si no se cuenta con PA's suficientes deberán consumirse los recursos preparados para la ruta.
				4. Si faltan 3 horas para el ataque deberá avanzar sin agotar la zona hasta completar la ruta.
		*/
		
		if(currentSaved.route.currentPoss == 0 && currentPoss.x == 0 && currentPoss.y == 0){
			try {
				await doAction("/api/beyond/desert/rain", "POST", { mode: "role"})
			}catch(err){
				
			}
			// ir a la siguiente posición
			const nextPoss = currentSaved.route.way[currentSaved.route.currentPoss + 1];
			if((await doAction("/api/beyond/desert/move", "POST", { x: nextPoss.x, y: nextPoss.y })).error){
				// TODO: acción si no logré moverme					
				const currentPAs = await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value');
				if(currentPAs == 0){ // consumir
					let inv = await getInventoryIds();
					console.log("No tiene PAs, intenta consumir");
					await takeSurvivalFood(currentSaved, inv);
					let canUseItem = false;
					//comer
					if(currentSaved?.startItems?.idInvFood === undefined || (await doAction("/api/beyond/desert/action", "POST", {item: currentSaved.startItems.idInvFood, action: getActionIdFromHtml(await doAction("/jx/beyond/partial/desert/actions", "POST", {}), currentSaved.startItems.idInvFood)})).error){
						//tomar agua
						if(currentSaved?.startItems?.idInvWater === undefined || (await doAction("/api/beyond/desert/action", "POST", {item: currentSaved.startItems.idInvWater, action: getActionIdFromHtml(await doAction("/jx/beyond/partial/desert/actions", "POST", {}), currentSaved.startItems.idInvWater)})).error){
							// TODO: acción si no logré comer ni tomar agua
						}else{
							currentSaved.startItems.idInvWater = undefined;
							canUseItem = true;
						}
					}else{
						currentSaved.startItems.idInvFood = undefined;
						canUseItem = true;
					}
					if(canUseItem){
						writeJSON(nameFile_dataSaved, dataSaved);
						return await main();
					}else{
						// TODO: Avisar que se ha quedado sin PAs y no logró consumir nada
					}
				}
			}else{
				currentSaved.route.currentPoss = currentSaved.route.currentPoss + 1;
				//writeJSON(nameFile_dataSaved, dataSaved);
				await goto('/jx/beyond/desert/cached');
				return await main();
			}
		}
		let tempCurrentPoss = {currentPoss};
    	const currentCoodinates = await getCurrentCoodinates();
		if(currentCoodinates != undefined){
			tempCurrentPoss = currentCoodinates;
		}
		// 5. Si se encuentra al final de la ruta en [0,0] entrar al pueblo, TODO: sino intentar acampar
		if(currentSaved.route.currentPoss != 0 && tempCurrentPoss.x == 0 && tempCurrentPoss.y == 0){
			const currentDate = getFormattedDate();
			if(dataSaved.test == undefined){
				dataSaved.test = {};
			}
			dataSaved.test[currentDate] = {};
			
			// salir del desierto
			let goTown = await doAction("/api/beyond/desert/exit", "POST", {});
			if(goTown.error){
				await doAction("/api/beyond/desert/exit/hero", "POST", {});
			}
			await new Promise(r => setTimeout(r, 1000));
			try{
				await goto('/jx/town/bank');
				await pag.waitForSelector('#header-rucksack-items', {timeout: 5000});
			}catch(err){
				console.log(`Error: ${err}`);
			}
			let inv = await getInventoryIds();
			await dropPlayerInventory(inv);
			let playInv = await getPlayerInventory(inv);
			let outfit = await searchItemIdInv([316], playInv);
			//console.log(`outfit: ${outfit}`);
			dataSaved.test[currentDate].outfit = outfit;
			
			let doActionObj = await doAction("/jx/town/house/dash", "POST", {});
			//console.log(`doActionObj: ${doActionObj}`);
			//dataSaved.test[currentDate].doActionObj = doActionObj;
			
			let getActionIdFromHtmlObj = getActionIdFromHtml(doActionObj, outfit);
			//console.log(`getActionIdFromHtmlObj: ${getActionIdFromHtmlObj}`);
			dataSaved.test[currentDate].getActionIdFromHtmlObj = getActionIdFromHtmlObj;
			if(getActionIdFromHtmlObj != undefined && getActionIdFromHtmlObj != null){
				dataSaved[`day${currentDay}`].currentStep = dataSaved[`day${currentDay}`].referenceStep + 1;
			}
			
			await doAction("/api/town/house/action", "POST", {item: outfit, action: getActionIdFromHtmlObj});
		}else{
			// 1. Evaluar si la zona esta controlada por los zombies, si esta controlada intentar liberar y actualizar para evaluar si siguie controlada, si sigue controlada repetir 3 veces antes de alertar.
			const contZ = parseInt(await pag.textContent('.zombies-cp'), 10);
			const contH = parseInt(await pag.textContent('.humans-cp'), 10);
			let purge = (currentSaved.purge != undefined && currentSaved.purge);
			if(contZ > contH || ( contZ > 0 && (purge && currentPoss.purged == undefined))){
				console.log(`Z:${contZ}, H:${contH}`);
				const attackTime = await pag.locator('div.attack-time').innerText();
				let canUseWeapon = false;
				let canUseWeaponBattery = false;
				let canUseHeroicAction = false;
				// atacar
				const contObjetive = (currentSaved.purge != undefined && currentSaved.purge) ? 0 : contH;
				
				let inv = await getInventoryIds();
				await dropPlayerInventory(inv);
				let playInv = await getPlayerInventory(inv);
				let deseInv = await getDesertInventory(inv);
				if(currentSaved.startItems.idInvFood != undefined){
					await moveItem(inv.IdInvDes, inv.IdInvPer, currentSaved.startItems.idInvFood);
				}
				if(currentSaved.startItems.idInvWater != undefined){
					await moveItem(inv.IdInvDes, inv.IdInvPer, currentSaved.startItems.idInvWater);
				}
				//console.error(`list: ${[...weaponListData.weaponList, ...weaponListData.weaponHeavyList]}`);
				//console.error(`objets: ${{...playInv, ...deseInv}}`)
				const combination = findClosestWeaponsCombination([...weaponListData.weaponList, ...weaponListData.weaponHeavyList].filter(o => o.id !== 12), contZ - contObjetive, {...playInv, ...deseInv});
				console.error(`combination: ${combination}`);
				if(combination != null){
					const orderedCombo = [...combination.combo]
					    .sort((a, b) => a.chance_kill - b.chance_kill);
					
					for (let i = 0; i < combination.combo.length && !canUseWeapon; i++) {
					    const useObj = combination.combo[i];
					    console.error(`Probando objeto ${i + 1}/${combination.combo.length}`);
					    console.error(`useObj:\n${JSON.stringify(useObj, null, 2)}`);
					    await moveItem(inv.IdInvDes, inv.IdInvPer, useObj.key);
					    let actionToDo = getActionIdFromHtml(
					        await doAction("/jx/beyond/partial/desert/actions", "POST", {})
					    );
					    if (actionToDo != null) {
							if((await doAction(
					            "/api/beyond/desert/action",
					            "POST",
					            {
					                item: useObj.key,
					                action: actionToDo
					            }
					        )).error){
						    	await moveItem(inv.IdInvPer, inv.IdInvDes, useObj.key);
						        console.error(
						            `No se puede usar ${useObj.key}. Probando siguiente combinación...`
						        );
							}else{
					        	canUseWeapon = true;
							}
					        console.error(
					            `Arma válida encontrada en la posición ${i}: ${useObj.key}`
					        );
					    } else {
					    	await moveItem(inv.IdInvPer, inv.IdInvDes, useObj.key);
					        console.error(
					            `No se puede usar ${useObj.key}. Probando siguiente combinación...`
					        );
					    }
					}
				}else{
					let battery = await searchItemIdInv([2], deseInv);
					if(battery != undefined){
						let weaponBattery = await searchItemIdInv(
						[
							291,   	//Puntero láser potente descargado
							102,   	//Devastador (vacío)
							186,   	//Lanza-pilas Mark II (vacío)
							98,   	//Lanzapilas 1-PDTG (vacío)
							99,   	//Táser de autodefensa (apagado)
							96   	//Batidora eléctrica (apagada)
						], deseInv);
						if(weaponBattery != undefined){
							await moveItem(inv.IdInvDes, inv.IdInvPer, battery);
							await moveItem(inv.IdInvDes, inv.IdInvPer, weaponBattery);
							await doAction("/api/beyond/desert/action", "POST", {item: weaponBattery, action: getActionIdFromHtml(await doAction("/jx/beyond/partial/desert/actions", "POST", {}), weaponBattery)});
							await doAction("/api/beyond/desert/action", "POST", {item: weaponBattery, action: getActionIdFromHtml(await doAction("/jx/beyond/partial/desert/actions", "POST", {}), weaponBattery)});
							canUseWeaponBattery = true;
						}
					}
					if(!canUseWeaponBattery && (!purge || /^~[0123]:/.test(attackTime))){
						if(currentSaved.usedHeroicAction == undefined && dataSaved.heroicAction.golpe){
							if((await doAction("/api/beyond/desert/heroic", "POST", {action: "3"})).error){}else{
								currentSaved.usedHeroicAction = true;
								canUseHeroicAction = true;
							}
							dataSaved.heroicAction.golpe = false;
						}else{
							if(currentSaved.usedHeroicAction == undefined && dataSaved.heroicAction.hallazgo){
								if((await doAction("/api/beyond/desert/heroic", "POST", {action: "2"})).error){}else{// , [PENDIENTE]
									currentSaved.usedHeroicAction = true;
									canUseHeroicAction = true;
									
									//TODO: usar globo
								}
								dataSaved.heroicAction.hallazgo = false;
							}else{
								if(currentSaved.usedHeroicAction == undefined && dataSaved.heroicAction.retorno && /^~[0]:/.test(attackTime) /* solo usar cuando queda 1 hora */){ 
									if((await doAction("/api/beyond/desert/heroic", "POST", {action: "1"})).error){}else{
										currentSaved.usedHeroicAction = true;
										canUseHeroicAction = true;
										dataSaved[`day${currentDay}`].currentStep = dataSaved[`day${currentDay}`].referenceStep + 1;
									}
									dataSaved.heroicAction.retorno = false;
								}else{
									if (/^~[0]:/.test(attackTime)) { // si queda 1 hora o menos acampar
										if(currentSaved.usedHeroicAction == undefined && dataSaved.heroicAction.pa){
											dataSaved.heroicAction.pa = false;
											if((await doAction("/api/beyond/desert/heroic", "POST", {action: "4"})).error){
											}else{
												currentSaved.usedHeroicAction = true;
												canUseHeroicAction = true;
												// TODO: evaluar si es mejor acampar que gastar esos PAs
												//await doAction("/api/beyond/desert/attack", "POST", {});
												//await doAction("/api/beyond/desert/attack", "POST", {});
												//await doAction("/api/beyond/desert/attack", "POST", {});
												await goto('/jx/beyond/desert/cached');
												return await main();
											}
										}else{
											const currentPAs = await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value');
											if(currentSaved.startItems.idInvFood != undefined){
												await moveItem(inv.IdInvDes, inv.IdInvPer, currentSaved.startItems.idInvFood);
											}
											if(currentSaved.startItems.idInvWater != undefined){
												await moveItem(inv.IdInvDes, inv.IdInvPer, currentSaved.startItems.idInvWater);
											}
											if(currentPAs > 0){
												let restPAs = currentPAs;
												for(;restPAs > 0;restPAs--){
													if(restPAs == 1){
														// cavar tumba
														await doAction("/api/beyond/desert/camping ", "POST", {action: "8"});
													}else{
														// mejorar campamento
														await doAction("/api/beyond/desert/camping ", "POST", {action: "7"});
														//await doAction("/api/beyond/desert/camping ", "POST", {action: "6"}); desacampar
													}
												}
											}else{
												// esconderse
												await doAction("/api/beyond/desert/camping ", "POST", {action: "6"});
											}
											dataSaved[`day${currentDay}`].camping = true;
											dataSaved[`day${currentDay + 1}`] = dataSaved[`day${currentDay}`];
											await goto('/jx/beyond/desert/cached');
											return;
										}
									}
								}
							}
						}
					}
				}
				currentPoss.purged = true;
				console.error(canUseWeapon + ":" + canUseHeroicAction + ":" +canUseWeaponBattery + ":" +purge);
				if(!canUseWeapon && !canUseHeroicAction && !canUseWeaponBattery && (!purge || /^~[0123]:/.test(attackTime))){ // TODO: help en foro
					if(dataSaved.postToDay == undefined){
						if(currentSaved.usedHeroicAction == undefined && dataSaved.heroicAction.retorno ){ // aun con retorno
							if((await doAction("/api/beyond/desert/heroic", "POST", {action: "1"})).error){}else{
								currentSaved.usedHeroicAction = true;
								canUseHeroicAction = true;
								dataSaved[`day${currentDay}`].currentStep = dataSaved[`day${currentDay}`].referenceStep + 1;
							}
							dataSaved.heroicAction.retorno = false;
						}else{ // ya no tengo retorno
							if((await doAction("/api/beyond/desert/heroic", "POST", {action: "3"})).error){}else{
								currentSaved.usedHeroicAction = true;
								canUseHeroicAction = true;
							}
							dataSaved.heroicAction.golpe = false;
							await goto('/jx/beyond/desert/cached');
							return await main();
						}
						dataSaved.postToDay = true;
					}
				}else{
					await goto('/jx/beyond/desert/cached');
					return await main();
				}
				
				
				// attack with PA: https://myhord.es/api/beyond/desert/attack POST {}
				// attack with AE: https://myhord.es/api/beyond/desert/heroic POST {action: "3"}
				// hallazgo		 : https://myhord.es/api/beyond/desert/heroic POST {action: "2", [PENDIENTE]}
				// retorno del he: https://myhord.es/api/beyond/desert/heroic POST {action: "1"}
				
				// cargar arma	 : https://myhord.es/api/beyond/desert/action POST {item: "26749394", action: "55"} // lanzapilas 1-PDTG
				// attack withCEL: https://myhord.es/api/beyond/desert/action POST {item: "26752892", action: "118"} //ATAQUE CON MOVIL
				
				// abrir maletin : https://myhord.es/api/beyond/desert/action POST {item: "26763264", action: "41"}
				// buscar agua	 : https://myhord.es/api/beyond/desert/action POST {item: "26753478", action: "167"}
				
				// acampar		 : https://myhord.es/api/beyond/desert/camping POST {action: "6"}
				// desacampar	 : https://myhord.es/api/beyond/desert/camping POST {action: "9"}
				// mejorar campam: https://myhord.es/api/beyond/desert/camping POST {action: "7"}
				// cavar una tumb: https://myhord.es/api/beyond/desert/camping POST {action: "8"}
				
			}else{
				// saquear ruina
				const digRuinButton = await pag.locator('#dig_ruin_button');
				if(await digRuinButton.count() > 0 && currentPoss.diggedRuin == undefined){ // urgar ruina
					currentPoss.diggedRuin = true;
					await digRuinButton.click();
					return await main();
				}
				// 2. Si es posible escavar se intentará recolectar recursos antes de moverse.
				const digButton = await pag.locator('#dig_button');
				if(await digButton.count() > 0  && currentPoss.digged == undefined){ // escavar
					try{
						await digButton.click({ timeout: 50000 });
						currentPoss.digged = true;
					}catch(e){
						console.log("digButton: " + e);
					}finally{
						await goto('/jx/beyond/desert/cached');
						return await main();
					}
				}
				if(!currentPoss.dried){
					currentPoss.dried = await pag
						.locator('#mgd-digging-note img')
						.evaluateAll(imgs =>
							imgs.some(img => img.src.includes('lock'))
						);
				}
				
				// 4. Si faltan 4 horas para el ataque deberá avanzar sin agotar la zona hasta completar la ruta.
				const mgdZoneNote = await pag.locator('#mgd-zone-note').count();
				const attackTime = await pag.locator('div.attack-time').innerText();
				let inv = await getInventoryIds();
				if (await mgdZoneNote > 0 || currentPoss.dried || currentPoss.skipPoss == true ||  (
					/^~[210]:/.test(attackTime) && (currentDay != 1 || await getCurrentCountCitizens() >= 37
													)
				)) {// moverse
					console.log("Inicia flujo para moverse");
					// 3. Al moverse si no se cuenta con PA's suficientes deberán consumirse los recursos preparados para la ruta.
					const currentPAs = await pag.locator('b[data-incidental-target="ap"]').getAttribute('data-value');
					if(currentPAs == 0){ // consumir
						console.log("No tiene PAs, intenta consumir");
						await takeSurvivalFood(currentSaved, inv);
						let canUseItem = false;
						//comer
						if(currentSaved?.startItems?.idInvFood === undefined || (await doAction("/api/beyond/desert/action", "POST", {item: currentSaved.startItems.idInvFood, action: getActionIdFromHtml(await doAction("/jx/beyond/partial/desert/actions", "POST", {}), currentSaved.startItems.idInvFood)})).error){
							//tomar agua
							if(currentSaved?.startItems?.idInvWater === undefined || (await doAction("/api/beyond/desert/action", "POST", {item: currentSaved.startItems.idInvWater, action: getActionIdFromHtml(await doAction("/jx/beyond/partial/desert/actions", "POST", {}), currentSaved.startItems.idInvWater)})).error){
								// TODO: acción si no logré comer ni tomar agua
							}else{
								currentSaved.startItems.idInvWater = undefined;
								canUseItem = true;
							}
						}else{
							currentSaved.startItems.idInvFood = undefined;
							canUseItem = true;
						}
						if(canUseItem){
							writeJSON(nameFile_dataSaved, dataSaved);
							return await main();
						}else{
							// TODO: Avisar que se ha quedado sin PAs y no logró consumir nada
						}
					}else{ // moverse
						console.log("Recoge por prioridad antes de moverse");
						// recoger items
						await dropPlayerInventory(inv);
						if(currentSaved.startItems.idInvFood != undefined){
							await moveItem(inv.IdInvDes, inv.IdInvPer, currentSaved.startItems.idInvFood);
						}
						if(currentSaved.startItems.idInvWater != undefined){
							await moveItem(inv.IdInvDes, inv.IdInvPer, currentSaved.startItems.idInvWater);
						}
						setPlayerInv(await getInventorySize(inv.IdInvPer));
						let playInv = await getPlayerInventory(inv);
						let deseInv = await getDesertInventory(inv);
						let takeHeavy = true;
						const weaponHeavyList = weaponListData.weaponHeavyList.map(o => o.id);
						const weaponList = weaponListData.weaponList.map(o => o.id);
						while(Object.keys(playInv).length < lastDataSaved.invSize && Object.keys(deseInv).length != 0){
							if(currentSaved.route.currentPoss <= 4){ // si se encuentra a X PA de distancia
								if(takeHeavy){
									//let playInvTemp = await searchMoveItem(inv.IdInvDes, inv.IdInvPer, weaponHeavyList); // solo toma las armas
									const primeraMitad = items.heavyList.slice(0, Math.floor(items.heavyList.length / 2));
									let playInvTemp = await searchMoveItem(inv.IdInvDes, inv.IdInvPer, primeraMitad);
									if(playInvTemp == undefined){
										takeHeavy = false;
										continue;
									}else{
										if(playInvTemp.target == undefined || playInvTemp.target == null){
											playInvTemp.target = await getHttpPlayerInventory(inv);
										}
										if(playInvTemp.source == undefined || playInvTemp.source == null){
											playInvTemp.source = await getHttpDesertInventory(inv);
										}
										setPlayerInv(playInvTemp);
										playInv = await getListItems(playInvTemp.target);
										deseInv = await getListItems(playInvTemp.source);
										takeHeavy = false;
									}
								}else{
									//let playInvTemp = await searchMoveItem(inv.IdInvDes, inv.IdInvPer, weaponList);// solo toma las armas
									const primeraMitad = items.list.slice(0, Math.floor(items.list.length / 2));
									let playInvTemp = await searchMoveItem(inv.IdInvDes, inv.IdInvPer, primeraMitad);
									if(playInvTemp == undefined){
										break;
									}else{
										if(playInvTemp.target == undefined || playInvTemp.target == null){
											playInvTemp.target = await getHttpPlayerInventory(inv);
										}
										if(playInvTemp.source == undefined || playInvTemp.source == null){
											playInvTemp.source = await getHttpDesertInventory(inv);
										}
										setPlayerInv(playInvTemp);
										playInv = await getListItems(playInvTemp.target);
										deseInv = await getListItems(playInvTemp.source);
									}
								}
							}else{
								if(takeHeavy){
									let playInvTemp = await searchMoveItem(inv.IdInvDes, inv.IdInvPer, items.heavyList);
									if(playInvTemp == undefined){
										takeHeavy = false;
										continue;
									}else{
										if(playInvTemp.target == undefined || playInvTemp.target == null){
											playInvTemp.target = await getHttpPlayerInventory(inv);
										}
										if(playInvTemp.source == undefined || playInvTemp.source == null){
											playInvTemp.source = await getHttpDesertInventory(inv);
										}
										setPlayerInv(playInvTemp);
										playInv = await getListItems(playInvTemp.target);
										deseInv = await getListItems(playInvTemp.source);
										takeHeavy = false;
									}
								}else{
									let playInvTemp = await searchMoveItem(inv.IdInvDes, inv.IdInvPer, items.list);
									if(playInvTemp == undefined){
										break;
									}else{
										if(playInvTemp.target == undefined || playInvTemp.target == null){
											playInvTemp.target = await getHttpPlayerInventory(inv);
										}
										if(playInvTemp.source == undefined || playInvTemp.source == null){
											playInvTemp.source = await getHttpDesertInventory(inv);
										}
										setPlayerInv(playInvTemp);
										playInv = await getListItems(playInvTemp.target);
										deseInv = await getListItems(playInvTemp.source);
									}
								}
							}
						}
						try{
							let pala = await searchItemIdInv([319], playInv);
							if(pala != undefined){
								await doAction("/api/beyond/desert/action", "POST", {item: pala, action: getActionIdFromHtml(await doAction("/jx/beyond/partial/desert/actions", "POST", {}), pala)});
							}
						}catch(exception){
							console.log(exception);
						}
						// actualizar GestHordes
						console.log("Actualizar GestHordes");
						await goto('/jx/beyond/desert/cached');
						await pag.waitForSelector('#header-rucksack-items');
						await updateGestHordes();
						await new Promise(r => setTimeout(r, 3500));
						// ir a la siguiente posición
						const nextPoss = currentSaved.route.way[currentSaved.route.currentPoss + 1];
						if((await doAction("/api/beyond/desert/move", "POST", { x: nextPoss.x, y: nextPoss.y })).error){
							// TODO: acción si no logré moverme
						}else{
							console.log(`Se mueve a [${nextPoss.x}, ${nextPoss.y}]`);
							currentSaved.route.currentPoss = currentSaved.route.currentPoss + 1;
							//writeJSON(nameFile_dataSaved, dataSaved);
							await goto('/jx/beyond/desert/cached');
							return await main();
						}
					}
				}
				
			}
		}
	}catch(exception){
		console.log(exception);
		//TODO: ADVERTIR POR TELEGRAM QUE NO FUE POSIBLE EJECUTAR NO°_PASO
	}finally{
		//writeJSON(nameFile_dataSaved, dataSaved);
	}
}

// flujo para aceptar la muerte cuando la partida termina
async function acceptDead(){
	await pag.waitForSelector('button[x-ajax-href="/jx/game/raventimes"]');
	
	const latestDay = Object.keys(dataSaved).sort((a, b) => parseInt(a.slice(3)) - parseInt(b.slice(3))).pop();
	await sendTelegramMessage(`Juego Terminado: ${latestDay} en el paso: ${dataSaved[latestDay].currentStep}`);
	try {
		const gifPath = `./debug/${lastDataSaved?.idTown}.gif`;
		await createGifFromPngs('./debug', gifPath, 250);
		await sendGif(gifPath);
	} catch (exception) {
		console.log('No se pudo generar/enviar el GIF:', exception);
	}
	try {
		fs.rmSync('./debug', { recursive: true, force: true });
		fs.mkdirSync('./debug', { recursive: true });
	} catch (exception) {
		console.log('No se pudo limpiar debug/:', exception);
	}
	
	dataSaved = {};
	lastDataSaved.inv = undefined;
	lastDataSaved.invSize = undefined;
	writeJSON(nameFile_dataSaved, dataSaved);
	
	lastWords = readJSON(lastWordsFile);
	//console.log(lastWords);
	await pag.type('#last_words', lastWords.dead[Math.floor(Math.random() * lastWords.dead.length)], { delay: 150 });
	await pag.on('dialog', async dialog => {
		//console.log(`Tipo de diálogo: ${dialog.type()}`);
		//console.log(`Mensaje: ${dialog.message()}`);
		await dialog.accept(); // acepta el alert
	});

	await pag.click('#rebirth_btn');
	await goto('/jx/ghost/welcome');
	return await main();
}

// busca un sitio activo y authentica con las credenciales
async function login(){
	// Se busca servidor activo
	if(!(await nav('https://myhord.es/'))){
		if(!(await nav('https://myhord.de/'))){
			if(!(await nav('https://myhord.eu/'))){
				if(!(await nav('https://myhord.fr/'))){
					//TODO: ACORTAR TIEMPO DE ESPERA PARA LA SIGUIENTE EJECUCIÓN, YA QUE NO SE LOGRÓ EJECUTAR
					return false;
				}
			}
		}
	}
	// Se recupera URL base final que si haya logrado responder
	basePath = new URL(pag.url()).origin;
	
	console.error("Iniciando Login: " + pag.url());
	// Se realiza autenticación
	await goto('/jx/public/login');
	console.error("Haciendo Login: " + pag.url());
	try{
		try{
			await pag.click('#et_login_button', {timeout: 7000});
		}catch(exception){
			console.error("No se encontró et_login_button:", exception);
		}
		await pag.waitForNavigation({ waitUntil: 'domcontentloaded' });
		await pag.type('input[name="login"]', el0, { delay: 150 });
		await pag.type('input[name="password"]', el1, { delay: 150 });
		console.error("Credenciales asignadas");
		await pag.evaluate(() => {
			const btn = document.querySelector('input[name="sign_in"]');
			if (btn) btn.removeAttribute('disabled');
		});
		console.error("Se dió click a sing in");
		await pag.click('input[name="sign_in"]', {timeout: 4000});
		await pag.waitForSelector('hordes-header-ui', {state: 'attached',timeout: 7000});
		console.error("Login Terminado: " + pag.url());
		return true;
	}catch(exception){
		if (exception.name === 'TimeoutError') {
			console.error("Se agotó el tiempo de espera al intentar hacer click");
		} else {
			console.error("Otro error ocurrió:", exception);
		}
	}
	return false;
}

//flujo para ingresar a un pueblo
async function joinToTown(){
	console.error("Uniendose a un pueblo: " + pag.url());
	let townsAvailable = (await doAction("/rest/v1/game/lobby/list", "GET", {})).towns.filter(
	  item => item.type === 2 &&
			  item.language === "es" &&
			  item.coalitions < item.population
	);
	try{
		const noInteresado = pag.getByText('No interesado');
		
		if (await noInteresado.isVisible().catch(() => false)) {
			await noInteresado.click();
			await pag.keyboard.press('Enter');
		}
	}catch(exception){
		
	}
	console.log(townsAvailable);
	//await sendDebugPhoto();
	await pag.locator('span.link.bold', { hasText: townsAvailable[0].name }).click();
	await pag.waitForSelector('button.modal-button.small.inline', {state: 'visible', timeout: 5000});

	const buttons = pag.locator('button.modal-button.small.inline');
	const joinButton = buttons.nth(1);
	await pag.waitForFunction(() => {
		const btns = document.querySelectorAll('button.modal-button.small.inline');
		return btns[1] && !btns[1].disabled;
	}, { timeout: 10000 });
	await joinButton.click();

	//await goto('/jx/game/jobcenter');
	await selectJob();
}

// se elije una profecion junto con sus habilidades
async function selectJob(){
	lastDataSaved.idTown = await (await pag.waitForSelector('hordes-town-onboarding', {state: 'attached', timeout: 10000 })).getAttribute('data-town');
	writeJSON(nameFile_lastDataSaved, lastDataSaved);
	// profession id 
	//	0 = 
	//	1 = 
	//	2 = habitante
	//	3 = escavador
	//	4 = guardian
	//	5 = explorador
	//	6 = domador
	//	7 = tecnico
	//	8 = 
	//	9 = hermitaño
	
	// base skills [25, 29, 33, 37, 41]
	
	await doAction("/rest/v1/game/welcome/" + lastDataSaved.idTown, "PATCH", {"identity": null, "profession": {"id": 3}, 
	// TODO: FUNCTION TO UPDATE LAST ID UPGRADES AVAILABLES
	//"skills": {"ids": [28, 32, 36, 40, 44]}});
	"skills": {"ids": [25, 29, 33, 37, 41]}});
	await new Promise(r => setTimeout(r, 2000));
	await goto('/jx/town/dashboard');
	await new Promise(r => setTimeout(r, 2000));
	return await main();
}

/*
	--------------------------
	UTILERIAS
	--------------------------
*/
// localiza la extensión MHO: instalación local de Edge, caché del repo o descarga desde la Chrome Web Store
async function resolveExtensionPath(){
	const extensionId = 'jolghobcgphmgaiachbipnpiimmgknno';
	// instalación local de Edge (Windows)
	if(process.env.LOCALAPPDATA){
		const basepath = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Edge', 'User Data', 'Default', 'Extensions', extensionId);
		try {
			const found = fs.readdirSync(basepath, { withFileTypes: true })
				.filter(dirent => dirent.isDirectory())
				.map(dirent => path.join(basepath, dirent.name))[0];
			if(found){
				return found;
			}
		} catch (err) {
			console.error('Error al leer la carpeta:', err);
		}
	}
	// caché de una descarga previa
	const cacheDir = path.join(".", "tests", "extension", extensionId);
	if(fs.existsSync(path.join(cacheDir, 'manifest.json'))){
		return cacheDir;
	}
	// descarga desde la Chrome Web Store
	try {
		const url = `https://clients2.google.com/service/update2/crx?response=redirect&prodversion=126.0.0.0&acceptformat=crx2,crx3&x=id%3D${extensionId}%26uc`;
		const response = await fetch(url);
		if(!response.ok){
			throw new Error(`HTTP ${response.status}`);
		}
		const crx = Buffer.from(await response.arrayBuffer());
		// formato CRX3: 'Cr24' + versión + tamaño de cabecera; el zip inicia después de la cabecera
		const headerSize = crx.readUInt32LE(8);
		const zipBuffer = crx.subarray(12 + headerSize);
		new AdmZip(zipBuffer).extractAllTo(cacheDir, true);
		return cacheDir;
	} catch (err) {
		console.error('No fue posible descargar la extensión:', err);
		return undefined;
	}
}
// navegación en url myhordes
async function goto(path){
	let response = await pag.goto(basePath + path);
	if (response && response.status() == 200) {
		return true;
	} else {
		return false;
	}
}
// navegación en url completa
async function nav(url){
	let response = await pag.goto(url);
	if (response && response.status() == 200) {
		return true;
	} else {
		return false;
	}
}
// ejecuta cualquier petición http en MyHordes
async function doAction(endpoint, method, bodyData) {
	const response = await pag.request.fetch(new URL(pag.url()).origin + endpoint, {
		method,
		headers: {
		"Accept": "application/json",
		"Content-Type": "application/json",
		"x-requested-with": "XMLHttpRequest"
		},
		data: (method !== "GET" && method !== "HEAD") ? bodyData : undefined
	});
	const contentType = response.headers()["content-type"];
	let result;
	if (contentType && contentType.includes("application/json")) {
		try{
			result = await response.json();
			logTrace(endpoint, method, bodyData, response?.status(), result);
		}catch(err){
			result = await response.text();
			logTrace(endpoint, method, bodyData, response?.status());
		}
	} else {
		result = await response.text();
		logTrace(endpoint, method, bodyData, response?.status());
	}
	return result;
}
// leer JSON desde archivo
function readJSON(filePath) {
	const data = fs.readFileSync(filePath);
	//console.log(data);
	return JSON.parse(data);
}
// escribir JSON en archivo
function writeJSON(filePath, data) {
	try {
		fs.mkdirSync(path.dirname(filePath), { recursive: true });
		fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
	} catch(error){
		//console.error(`Error al crear cambios para archivo ${filePath} en temporal: `, error.message);
	}
	
	// Agregar y commitear cambios
	try{
		retryPush(filePath, 4);
		console.log(`Archivo ${filePath} actualizado`);
	} catch(error){
		//console.error(`Error al guardar cambios para archivo ${filePath} en GitHub: `, error.message);
	}
}

function retryPush(filePath = ".", m = 3){
	execSync('git config user.name "github-actions[bot]"');
	execSync('git config user.email "41898282+github-actions[bot]@users.noreply.github.com"');
	execSync(`git add ${filePath}`);
	execSync(`git commit -m "file changed: ${filePath}"`);
	for(let i = 0; i < m; i++){
    	try {
			execSync('git pull --rebase https://x-access-token:' + process.env.GITHUB_TOKEN + '@github.com/' +process.env.GITHUB_REPOSITORY +'.git main');
			execSync('git push https://x-access-token:' + process.env.GITHUB_TOKEN + '@github.com/' + process.env.GITHUB_REPOSITORY + '.git HEAD:main');
			break;
	    } catch (e) {
	        if(i === (m - 1)) {
				console.log("no se logró guardar cambios");
			}else{
				console.log(execSync('git status --porcelain').toString());
				console.log(execSync('git branch').toString());
				console.log(execSync('git remote -v').toString());
				execSync(`git add .`);
				execSync(`git commit -m "file changed: ."`);
			}
	    }
	}
}

// obtiene el tamaño maximo del inventario
async function getInventorySize(idInv){
	if(lastDataSaved.invSize != undefined){
		return lastDataSaved.invSize;
	}
	if(idInv == undefined){
		return undefined;
	}
	const listItems = await doAction("/rest/v1/game/inventory/" + idInv, "GET", {});
	if(listItems != undefined){
		return listItems.size;
	}else{
		return undefined;
	}
}
// obtiene el listado de items existentes en inventario indicado
async function getInventory(idInv){
	if(idInv == undefined){
		return undefined;
	}
	console.log("idInv: " + idInv);
	let temp = await doAction("/rest/v1/game/inventory/" + idInv, "GET", {});
	//console.log("TEMP: " + temp);
	return await getListItems(temp);
}
async function getHttpResponseInventory(idInv){
	if(idInv == undefined){
		return undefined;
	}
	return await doAction("/rest/v1/game/inventory/" + idInv, "GET", {});
}
// obtiene el listado de items existentes en inventario indicado
async function getListItems(listItems){
	const items = {};
	if(listItems.categories){
		for (let i = 0; i < listItems.categories.length; i++) {
			let cat = listItems.categories[i];
			for (let j = 0; j < cat.items.length; j++) {
				let item = cat.items[j];
				items[item.i]={c:item.c,p:item.p};
			}
		}
	}else{
		for (let i = 0; i < listItems.items.length; i++) {
			let item = listItems.items[i];
			items[item.i]={c:item.c,p:item.p};
		}
	}
	return items;
}
// obtiene el listado de items existentes en el almacen
async function getStorageInventory(inv) {
	return await getInventory(inv.IdInvSto);
}
// obtiene el listado de items existentes en el inventario del jugador
async function getPlayerInventory(inv) {
	return await getInventory(inv.IdInvPer);
}
// obtiene el listado de items existentes en el baul
async function getBaulInventory(inv) {
	return await getInventory(inv.IdInvBau);
}
// obtiene el listado de items existentes en el desierto
async function getDesertInventory(inv) {
	return await getInventory(inv.IdInvDes);
}
// obtiene el listado de items existentes en el inventario del jugador
async function getHttpPlayerInventory(inv) {
	return await getHttpResponseInventory(inv.IdInvPer);
}
// obtiene el listado de items existentes en el desierto
async function getHttpDesertInventory(inv) {
	return await getHttpResponseInventory(inv.IdInvDes);
}
// recupera los ids de los inventarios Personal, Storage y Baul
// @return: inv : {IdInvPer, IdInvSto, IdInvBau, IdInvDes}
async function getInventoryIds() {
	try {
		currentPath = new URL(pag.url()).pathname;
		if(currentPath != "/jx/beyond/desert/cached"){
			if(lastDataSaved.inv != undefined){
				return lastDataSaved.inv;
			}else{
				const inventoryElement = new JSDOM(await doAction("/jx/town/bank", "GET", {})).window.document.querySelector("hordes-inventory");
				if (inventoryElement) {
					const IdInvPer = inventoryElement.getAttribute("data-inventory-a-id");
					if(IdInvPer){
						idPlayerInv = IdInvPer;
					}
					const IdInvSto = inventoryElement.getAttribute("data-inventory-b-id");
					
					const inventoryHouseElement = new JSDOM(await doAction("/jx/town/house/dash", "GET", {})).window.document.querySelector("hordes-inventory");
					if(inventoryHouseElement){
						const IdInvBau = inventoryHouseElement.getAttribute("data-inventory-b-id");
						lastDataSaved.inv = {
							IdInvPer: IdInvPer,
							IdInvSto: IdInvSto,
							IdInvBau: IdInvBau
						};
						return { IdInvPer, IdInvSto, IdInvBau };
					} else {
						console.error("No se encontró el elemento <hordes-inventory> en el HTML.");
						return undefined;
					}
				}
			}
		}else{
			const inventoryElementDesert = new JSDOM(await doAction("/jx/beyond/desert/cached", "POST", {})).window.document.querySelector("hordes-inventory");
			if (inventoryElementDesert) {
				const IdInvPer = inventoryElementDesert.getAttribute("data-inventory-a-id");
				if(IdInvPer){
					idPlayerInv = IdInvPer;
				}
				const IdInvDes = inventoryElementDesert.getAttribute("data-inventory-b-id");
				
				return { IdInvPer, IdInvDes };
			} else {
				console.error("No se encontró el elemento <hordes-inventory> en el HTML.");
				return undefined;
			}
		}
	} catch (error) {
		console.error("Error al obtener los IDs:", error);
	}
	return undefined;
}
// cierra el portal del pueblo
async function closePortal(){
	return await doAction("/rest/v1/game/town/core/door", "PATCH", {action: "close"});
}
// utiliza un objeto del almacen y lo regresa
async function UseAndReturn(inv, storageInventory, item, act){
	let stoInv = searchItemIdInv([item], storageInventory)
	if(stoInv){
		await doAction("/rest/v1/game/inventory/"+inv.IdInvSto+"/"+stoInv, "PATCH", {d: "up", mod: null, to: inv.IdInvPer});
		let plaInv = searchItemIdInv([item], await getPlayerInventory(inv))
		if(plaInv){
			await doAction("/api/town/house/action", "POST", {item: plaInv, action: getActionIdFromHtml(await doAction("/jx/town/house/dash", "POST", {}), plaInv)});
			//console.log("/rest/v1/game/inventory/"+inv.IdInvPer+"/"+plaInv);
			//console.log({d: "down", mod: null, to: inv.IdInvSto});
			await doAction("/rest/v1/game/inventory/"+inv.IdInvPer+"/"+plaInv, "PATCH", {d: "down", mod: null, to: inv.IdInvSto});
		}
	}
}
function getActionIdFromHtml(htmlText, provokingId) {
	const doc = new JSDOM(htmlText).window.document;
	const li = doc.querySelector(`li[x-provoking-id="${provokingId}"]`);
	return li ? li.getAttribute("x-action-id") : null;
}

// mueve un objeto entre inventarios
async function moveItem(fromIdInv, toIdInv, id){
	let dir = "";
	if(fromIdInv == idPlayerInv){
		dir = "down";
	}else {
		dir = "up";
	}
	return (await doAction("/rest/v1/game/inventory/"+fromIdInv+"/"+id, "PATCH", {d: dir, mod: null, to: Number(toIdInv)}));
}
// busca y mueve un objeto entre inventarios
async function searchMoveItem(fromIdInv, toIdInv, arrItemsToSearch){
	let id = searchItemIdInv(arrItemsToSearch, await getInventory(fromIdInv));
	if(id != undefined){
		return await moveItem(fromIdInv, toIdInv, id);
	} else {
		return undefined;
	}
}
// devuelve todo el contenido del inventario Personal al Storage
async function dropPlayerInventory(inv){
	if(inv.IdInvSto != undefined){
		await doAction("/rest/v1/game/inventory/" + inv.IdInvPer, "PATCH", {d: "down-all", mod: null, to: inv.IdInvSto});
	}
	if(inv.IdInvDes != undefined){
		await doAction("/rest/v1/game/inventory/" + inv.IdInvPer, "PATCH", {d: "down-all", mod: null, to: inv.IdInvDes});
	}
}
// recupera objetos del almacen para una exploracion
async function prepareToExplore(inv, storageInventory){
	const currentDate = getFormattedDate();
	if(dataSaved.test == undefined){
		dataSaved.test = {};
	}
	dataSaved.test[currentDate] = {};
	
	//tirar inventario
	await doAction("/rest/v1/game/inventory/" + inv.IdInvPer, "PATCH", {d: "down-all", mod: null, to: inv.IdInvSto});
	const waters = items.waters.map(water => water.id);
	if((await doAction("/rest/v1/game/town/facilities/well", "GET", {})).error){
		let idW = searchItemIdInv(waters, storageInventory);
		if(idW){
			await doAction("/rest/v1/game/inventory/"+inv.IdInvSto+"/"+idW, "PATCH", {d: "up", mod: null, to: inv.IdInvPer});
		}
	}
	const foods = items.foods.map(food => food.id);;
	//recoger comida
	let abrelatas = searchItemIdInv([12,17,20,140], storageInventory);
	let idF = searchItemIdInv(abrelatas?foods:foods.slice(1), storageInventory);
	if(idF){
		let actInv = await doAction("/rest/v1/game/inventory/"+inv.IdInvSto+"/"+idF, "PATCH", {d: "up", mod: null, to: inv.IdInvPer});
		dataSaved.test[currentDate].actInv0 = actInv;
		if(actInv?.success){
			//evalua si se recogió una lata
			let hasLata = searchItemIdInv([3], actInv?.target);
			dataSaved.test[currentDate].hasLata = hasLata;
			if(hasLata){
				//recoge abre latas
				actInv = await doAction("/rest/v1/game/inventory/"+inv.IdInvSto+"/"+abrelatas, "PATCH", {d: "up", mod: null, to: inv.IdInvPer});
				dataSaved.test[currentDate].actInv1 = actInv;
				if(actInv?.success){
					//abre la lata
					await doAction("/api/town/house/action", "POST", {item: hasLata, action: getActionIdFromHtml(await doAction("/jx/town/house/dash", "POST", {}), hasLata)});
					if(abrelatas = searchItemIdInv([12,17,20,140], await getPlayerInventory(inv))){
						dataSaved.test[currentDate].abrelatas = abrelatas;
						//regresa el abre latas
						await doAction("/rest/v1/game/inventory/"+inv.IdInvPer+"/"+abrelatas, "PATCH", {d: "down", mod: null, to: inv.IdInvSto});
					}
				}else{
					// regresa la lata
					await doAction("/rest/v1/game/inventory/"+inv.IdInvPer+"/"+hasLata, "PATCH", {d: "down", mod: null, to: inv.IdInvSto});
					idF = searchItemIdInv(foods.slice(1), storageInventory);
					actInv = await doAction("/rest/v1/game/inventory/"+inv.IdInvSto+"/"+idF, "PATCH", {d: "up", mod: null, to: inv.IdInvPer});
				}
			}
			//evalua si se recogió un doggybag
			let hasDoggyBag = searchItemIdInv([118], actInv?.target);
			dataSaved.test[currentDate].hasDoggyBag1 = hasDoggyBag;
			let tempPlayerInv = await getPlayerInventory(inv);
			dataSaved.test[currentDate].hasDoggyBag2_inv = tempPlayerInv;
			hasDoggyBag = searchItemIdInv([118], tempPlayerInv);
			dataSaved.test[currentDate].hasDoggyBag2 = hasDoggyBag;
			if(hasDoggyBag){
				//abre doggy-back
				let doActionObj = await doAction("/jx/town/house/dash", "POST", {});
				dataSaved.test[currentDate].doActionObj = doActionObj;
				let getActionIdFromHtmlObj = getActionIdFromHtml(doActionObj, hasDoggyBag);
				dataSaved.test[currentDate].getActionIdFromHtmlObj = getActionIdFromHtmlObj;
				await doAction("/api/town/house/action", "POST", {item: hasDoggyBag, action: getActionIdFromHtmlObj});
			}
		}
	}
	let pI = await getPlayerInventory(inv);
	return {idFood:searchItemId(foods, pI), idWater:searchItemId(waters, pI), idInvFood:searchItemIdInv(foods, pI), idInvWater:searchItemIdInv(waters, pI)}
}
// busca un item en un inventario ya sea Baul, Personal o Storage
function searchItemIdInv(arrItemsToSearch, arrItemsStorage) {
	for (let item in arrItemsStorage) {
		for (let i = 0; i < arrItemsToSearch.length; i++) {
			if(arrItemsToSearch[i] === arrItemsStorage[item].p){
				return item.toString();
			}
		}
	}
	return undefined;
}
function searchItemId(arrItemsToSearch, arrItemsStorage) {
	for (let item in arrItemsStorage) {
		for (let i = 0; i < arrItemsToSearch.length; i++) {
			if(arrItemsToSearch[i] === arrItemsStorage[item].p){
				return arrItemsToSearch[i];
			}
		}
	}
	return undefined;
}
// consulta a gesthordes
async function getGestHordes(){
	const raw = await readFile('./data/gestHordes.json', 'utf-8');
	return JSON.parse(raw);
}
async function getWeaponsGestHordes() {
	const raw = await readFile('./data/weapons.json', 'utf-8');
	return JSON.parse(raw);
}

// actualiza GestHordes
async function updateGestHordes(){
	// activar actualización de herramientas externas
	try{
		if(!externalTools) {
			await pag.waitForSelector('.mho-new-changelog', {timeout: 10000});
			await pag.evaluate(() => {
				return new Promise(resolve => {
					setTimeout(() => {
						const el = document.querySelector('.mho-new-changelog');
						if (el) {
							el.classList.add('mho-btn-opened');
						}
						resolve();
					}, 4000);
				});f
			});
			try{
				let syncExtTools = await asegurarCheckedLi('#synchronize_external_tools');
				if(syncExtTools){
					console.log("Se logró activar #synchronize_external_tools");
				}else{
					console.log("No se logró activar #synchronize_external_tools");
				}
			}catch(exception){
				console.log("No se logró activar #synchronize_external_tools: " + exception);
			}
			await pag.check('#synchronize_external_tools_input', {timeout: 5000});
			externalTools = true;
		}
	}catch(exception){
		//throw new Error("Error updateGestHordes: " + exception);
		console.log("No se reconoce activo las ExternalTools" + exception);
	}
	if(externalTools){
		try{
			await pag.waitForSelector('.log-complete-link', { state: 'visible', timeout: 4000 });
			await pag.click('.log-complete-link >> nth=0');
			await new Promise(r => setTimeout(r, 100));
		}catch(exception){
			console.log("No se logró abrir el log completo del desierto: " + exception);
		}
		try{
			await pag.waitForSelector('#mh-update-external-tools', { state: 'visible', timeout: 12000 });
			await pag.click('#mh-update-external-tools');
			await new Promise(r => setTimeout(r, 12000));
		}catch(exception){
			console.log("Hordes: " + exception);
		}
	}else{
		console.log("No fue posible actualizar GestHordes");
	}
}
// crea una ruta basada en GestHordes
async function getRoute(PAs, tGroupControl = 3){
	//console.log(`(PAs: ${PAs})`);
	gestHorderData = await getGestHordes();
	const zones = gestHorderData.data.carte.zones;
	const map = [];
	for (const key in zones) {
		const zone = zones[key];
		const { x, y } = zone;
		if (!map[y]) {
			map[y] = [];
		}
		let totalPeso = 0;
		zone.opt = 
			//	((zone.dried) ? 0 : 2) // agotada
				((zone.fouille_lvl != null) ? zone.fouille_lvl : ((zone.dried) ? 0 : 2))
			+	((zone.bat_id != null && !zone.empty)? 1 : 0) // con ruina sin agotar
			//+	(zone.items.forEach(item => totalPeso += items.ruteValue[item.item_id] || 0) || 0) // objetos que vale la pena recoger
		;
		//console.log(`${zone.opt} ${((zone.dried) ? 0 : 2)} ${((zone.bat_id != null && !zone.empty)? 2 : 0)} ${(zone.items.forEach(item => totalPeso += items.ruteValue[item.item_id] || 0) || 0)}`);
		map[y][x] = zone;
	}
/*
	Reglas para genera rutas completas:
		[*] Si el total de PAs es impar redondear a par hacia abajo ( 5 PAs -> 4 PAs, 9 PAs -> 8 PAs ) = Math.floor( 9 / 2 ) * 2
		[*] Si en una ruta se desplaza hacia abajo o hacia arriba, ya no se cambia de dirección hasta pasado la mitad de los PAs (ruta de retorno)
		[*] Si en una ruta se desplaza hacia la izquierda o derecha, ya no se cambia de dirección hasta pasado la mitad de los PAs (ruta de retorno)
		[*] (analizando) Si la ruta inicia en una dirección el ultimo movimiento no puede ser en esa misma dirección
	
	Reglas para generar rutas seguras:
		[-] El total de control del equipo debe ser mayor o igual a la predicción maxima de zombies en cada celda del recorrido
		Primeros días:
			(evaluar como reaccionar) Si la zona tiene un minimo (1 o 2) de zombies el riesgo de contener zombies proximos es mayor
				posibles acciones:
					[-] Si el jugador aun tiene golpe para reducir el total de zombies es posible el desplazamiento
					[-] Si el jugador ya no tiene golpe deberá evaluarse la información de las 8 casillas adyacentes para determinar la dirección mas segura (la que contendrá menos zombies en la predicción)
		Mediados días y posterior:
			[-] No pasar si la zona proxima no ha sido explorada y en la celda actual de la ruta ya se alcanzo el control del grupo

	Reglas para generar rutas optimas (no agotadas):
		[ ] Rutas con ruinas aún disponibles suman 1 recolección adicional
		[ ] Utilizar el contador de cabadas totales faltantes para medir cuanto falta para agotar en total cada ruta
		[ ] Primeros días (1 - 2) al menos el 80% de las zonas no estan agotadas
		[ ] Mediados días (3 - 4) al menos el 55% de las zonas no estan agotadas
		[ ] Mediados días (5 - 6) al menos el 25% de las zonas no estan agotadas
	
	Reglas para ciudades largas:
		[ ] Si se excede el día 7, deberá hacerse ruta solo si se cumplen las reglas mas exigentes de seguridad y de optimización
*/
	// Se cierra el total de PAs a un numero par
	const tPAs = Math.floor( PAs / 2 ) * 2;
	
	// Pasos:
	// 1. se generan todas las rutas posibles en cada dirección con los PAs indicados usando (Reglas para genera rutas completas)
	await createRoutes(tPAs);
	
	// 2. se ponderan las rutas y se recupera la mas alta
	const village = getVillageInfo();
	//console.log(village);
	let rutaOpt = {way:[]};
	let tFOpt = -1;
	for await (const chunk of loadRoutesInChunks(path.join(constFile, `routes_${tPAs}.bin.br`), 32)) {
		// Procesar rutas en paralelo dentro del chunk
		const resultados = await Promise.all(chunk.map(async (ruta) => {
			let tOpt = 0;
        	let zonePrev = undefined;
			for (let p of ruta) {
				try {
					const zone = map[village.y - p[1]][p[0] + village.x];
					tOpt += zone.opt;
					// Usa la estimación para el primer limpiado, si no hay estimación deja la ruta, hasta el momento se descartan todas las completamente inseguras
					if(zone.zombie_estim != null && zone.zombie_estim > tGroupControl){
						return { tOpt: -1, ruta: {}};
					}
					// TODO: no ejecutarse si aun esta disponible el golpe
        			if(zonePrev != undefined && zone.zombie_estim == null){
                        if(zonePrev.zombie_estim != null && zonePrev.zombie_estim >= (tGroupControl - 1)){
							return { tOpt: -1, ruta: {}};
                        }
                    }
					zonePrev = zone;
				} catch (exception ){
					//console.log(`y:${p[1] + village.y}, x:${p[0] + village.x}`);
					return { tOpt: -1, ruta: {}};
				}
			}
			return { tOpt, ruta };
		}));
		let rutaOptTemp = [];
		// Reducir resultados parciales
		for (let { tOpt, ruta } of resultados) {
			if (tOpt > tFOpt) {
				tFOpt = tOpt;
				rutaOptTemp = ruta;
			}
		}
		let possWay = 0;
		for (let p of rutaOptTemp) {
			rutaOpt.way[possWay] = {x:p[0], y:p[1]};
			possWay++;
		}
		
	}
	// 3. agrega cuenta e información de zonas agotadas para determinar segun el día actual si vale la pena hacer o no la ruta
	//console.log(rutaOpt);
	rutaOpt.tNotDried = -2;
	rutaOpt.tOpt = -4;
	for (let p of rutaOpt.way) {
		const zone = map[village.y - p.y][p.x + village.x];
		p.dried = zone.dried;
		p.opt = 
			//	((zone.dried) ? 0 : 2) // agotada
				((zone.fouille_lvl != null) ? zone.fouille_lvl : ((zone.dried) ? 0 : 2))
			+	((zone.bat_id != null && !zone.empty)? 1 : 0) // con ruina sin agotar
		rutaOpt.tOpt += p.opt;
		if(p.dried == null){
			p.dried = false;
		}
		if(!map[village.y - p.y][p.x + village.x].dried){
			rutaOpt.tNotDried++;
		}
		console.log(`PAs: [${tPAs}], local: [${p.x},${p.y}], map: [${p.x + village.x},${village.y - p.y}], opt: [${p.opt}]`);
	}
	console.log(`PAs: [${tPAs}], tOpt: [${rutaOpt.tOpt}]`);
	rutaOpt.currentPoss = 0;
	let lessPAs = {};
	if(tPAs > 2){
		lessPAs = await getRoute(tPAs - 2, tGroupControl)
	}else{
		return rutaOpt;
	}
	if(Object.keys(lessPAs).length !== 0 && lessPAs.tOpt > (Math.sqrt(tPAs - 2) + 1) && lessPAs.tOpt >= rutaOpt.tOpt - 1){
		rutaOpt = lessPAs;
	}
	if(rutaOpt.tOpt > (((Math.sqrt(tPAs) / tPAs) * (tPAs - 2)) * 2 )){
		return rutaOpt;
	}else{
		return {};
	}
}

/*
test('route', async ({ page }) => {
	createRoutes(4);
	createRoutes(6);
	createRoutes(8);
	createRoutes(10);
	createRoutes(12);
	createRoutes(14);
	createRoutes(16);
	//createRoutes(18);
	//createRoutes(20);
	//createRoutes(22);

	//createRoutes(24);
	//createRoutes(26);
	//createRoutes(28);
	//createRoutes(30);
	//createRoutes(32);
	//createRoutes(34);
	//createRoutes(36);
	//createRoutes(38);
	//createRoutes(40);
	
	let PAs = 8;
	for await (const chunk of loadRoutesInChunks(path.join(constFile, `routes_${PAs}.json`), 32)) {
		for (let ruta of chunk) {
			for (let p of ruta) {
				
				console.log(`(${p[0]}, ${p[1]})`);
			}
		}
	}
});
*/
//Crea todas las rutas posibles existentes con la cantidad de PA dados desde el origen indicado
function* generateRoutesGen(PAs, Ox = 0, Oy = 0, x = 0, y = 0, currentPA = 0, path = [], visited = new Set(), seenRoutes = new Set()) {
    if (currentPA === PAs) {
        if (Ox === x && Oy === y) {
            let fullPath = [...path, [x,y]];
            let routeKey = fullPath.map(p => `${p[0]},${p[1]}`).join("|");
            let reverseKey = [...fullPath].reverse().map(p => `${p[0]},${p[1]}`).join("|");
            if (seenRoutes.has(reverseKey)) {
                return;
            }

            seenRoutes.add(routeKey);
            yield fullPath;
        }
        return;
    }

    let moves = [
        {dx: 1, dy: 0},   // derecha
        {dx: -1, dy: 0},  // izquierda
        {dx: 0, dy: 1},   // arriba
        {dx: 0, dy: -1}   // abajo
    ];

    for (let move of moves) {
        let newX = x + move.dx;
        let newY = y + move.dy;

        let posKey = `${newX},${newY}`;
        if (visited.has(posKey)) {
            continue;
        }

        let newPath = [...path, [x,y]];
        let newVisited = new Set(visited);
        newVisited.add(posKey);

        yield* generateRoutesGen(PAs, Ox, Oy, newX, newY, currentPA+1, newPath, newVisited, seenRoutes);
    }
}
class RouteToBinaryStream extends Transform {
    constructor() {
        super({ objectMode: true }); // Recibe objetos (arrays), emite Buffers
    }

    _transform(route, encoding, callback) {
        if (!route || route.length === 0) return callback();

        // Tamaño: 2 (longitud) + 4 (primer punto X,Y) + (longitud - 1) * 2 (deltas dx,dy)
        const size = 2 + 4 + (route.length - 1) * 2;
        const buf = Buffer.alloc(size);
        let offset = 0;

        // 1. Longitud de la ruta
        buf.writeUInt16LE(route.length, offset);
        offset += 2;

        // 2. Primer punto (coordenadas absolutas)
        buf.writeInt16LE(route[0][0], offset);
        offset += 2;
        buf.writeInt16LE(route[0][1], offset);
        offset += 2;

        // 3. Puntos siguientes (deltas: diferencias respecto al anterior)
        for (let i = 1; i < route.length; i++) {
            buf.writeInt8(route[i][0] - route[i-1][0], offset); // dx
            offset += 1;
            buf.writeInt8(route[i][1] - route[i-1][1], offset); // dy
            offset += 1;
        }

        this.push(buf);
        callback();
    }
}


async function createRoutes(PAs, Ox = 0, Oy = 0) {
    const filePath = path.join(process.cwd(), 'tests/constants', `routes_${PAs}.bin.br`);

    if (fs.existsSync(filePath)) {
        return {};
    }

    fs.mkdirSync(path.dirname(filePath), { recursive: true });

    return new Promise((resolve, reject) => {
        const fileStream = fs.createWriteStream(filePath);
        const brotliStream = zlib.createBrotliCompress({
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } // Nivel 9 es más estable en memoria
        });
        const binaryStream = new RouteToBinaryStream();

        binaryStream.pipe(brotliStream).pipe(fileStream);

        fileStream.on('error', reject);
        brotliStream.on('error', reject);
        binaryStream.on('error', reject);

        let count = 0;
        const generator = generateRoutesGen(PAs, Ox, Oy);

        // Función que maneja la escritura respetando la capacidad del stream
        const writeNext = () => {
            let canWrite = true;
            
            while (canWrite) {
                const result = generator.next();
                
                // Si el generador terminó, cerramos el stream
                if (result.done) {
                    binaryStream.end();
                    return;
                }

                // Escribimos la ruta. write() devuelve false si el buffer interno está lleno
                canWrite = binaryStream.write(result.value);
                count++;

                // 📊 Log de progreso cada 50,000 rutas (ajusta según necesites)
                // Esto es CRUCIAL para saber que el proceso no se colgó en PAs 18
                if (count % 50000 === 0) {
                    console.log(`⏳ Generadas ${count.toLocaleString()} rutas... (PAs: ${PAs})`);
                }

                // ⚠️ MANEJO DE BACKPRESSURE:
                // Si el buffer está lleno, dejamos de escribir y esperamos al evento 'drain'
                if (!canWrite) {
                    binaryStream.once('drain', writeNext);
                    return;
                }
            }
        };

        // Iniciar el ciclo de escritura
        writeNext();

        // Cuando todo se haya escrito físicamente en el disco
        fileStream.on('finish', () => {
            console.log(`✅ Se guardaron y comprimieron ${count.toLocaleString()} rutas en ${filePath}`);
            
            const stats = fs.statSync(filePath);
            if (stats.size === 0) {
                reject(new Error(`El archivo ${filePath} se generó con 0 bytes.`));
                return;
            }

            try {
                retryPush(filePath);
                console.log(`📦 Archivo ${filePath} actualizado en GitHub`);
            } catch (error) {
                console.error(`❌ Error al guardar cambios para archivo ${filePath}:`, error.message);
            }
            
            resolve({});
        });
    });
}

async function* loadRoutesInChunks(filename, chunkSize = 100) {
    const ext = path.extname(filename);
	console.log (filename);

    if (ext === '.json') {
        const fileStream = fs.createReadStream(filename);
        const rl = readline.createInterface({
            input: fileStream,
            crlfDelay: Infinity
        });

        let buffer = [];
        for await (const line of rl) {
            if (line.trim().length === 0) continue;
            buffer.push(JSON.parse(line));
            if (buffer.length === chunkSize) {
                yield buffer;
                buffer = [];
            }
        }
        if (buffer.length > 0) yield buffer;
        return;
    }
    if (ext === '.br' || filename.includes('.bin.br')) {
        // Verificar que el archivo no esté vacío o corrupto antes de leer
        const stats = fs.statSync(filename);
        if (stats.size === 0) {
            throw new Error(`El archivo ${filename} está vacío. Regenera el archivo .bin.br`);
        }

        const fileStream = fs.createReadStream(filename);
        const brotliStream = zlib.createBrotliDecompress();
        
        fileStream.pipe(brotliStream);

        let pendingBuffer = Buffer.alloc(0);
        let currentChunk = [];

        try {
            for await (const chunk of brotliStream) {
                pendingBuffer = Buffer.concat([pendingBuffer, chunk]);
                let offset = 0;
                
                while (offset + 2 <= pendingBuffer.length) {
                    const routeLength = pendingBuffer.readUInt16LE(offset);
                    const routeSizeBytes = 2 + 4 + (routeLength - 1) * 2;
                    
                    if (offset + routeSizeBytes > pendingBuffer.length) {
                        break; // Esperar más datos
                    }
                    
                    // Decodificar ruta
                    const route = [];
                    let x = pendingBuffer.readInt16LE(offset + 2);
                    let y = pendingBuffer.readInt16LE(offset + 4);
                    route.push([x, y]);
                    
                    let currentOffset = offset + 6;
                    for (let i = 1; i < routeLength; i++) {
                        x += pendingBuffer.readInt8(currentOffset);
                        y += pendingBuffer.readInt8(currentOffset + 1);
                        route.push([x, y]);
                        currentOffset += 2;
                    }
                    
                    currentChunk.push(route);
                    offset += routeSizeBytes;
                    
                    if (currentChunk.length === chunkSize) {
                        yield currentChunk;
                        currentChunk = [];
                    }
                }
                
                if (offset > 0) {
                    pendingBuffer = pendingBuffer.subarray(offset);
                }
            }
            
            if (currentChunk.length > 0) {
                yield currentChunk;
            }
        } catch (err) {
            if (err.code === 'Z_BUF_ERROR' || err.code === 'Z_DATA_ERROR') {
                throw new Error(
                    `El archivo ${filename} está corrupto o incompleto (no es un stream Brotli válido). ` +
                    `Verifica que se haya generado correctamente con la función createRoutes.`
                );
            }
            throw err;
        }
        return;
    }

    throw new Error(`Extensión de archivo no soportada: ${ext}. Usa .json o .bin.br`);
}
// Recupera información de la villa
function getVillageInfo(){
	if(gestHorderData == undefined){
		return undefined;
	}
	const ville = gestHorderData.data.general.ville;
	const sizeX = ville.width;
	const sizeY = ville.height;
	const villX = ville.pos_x;
	const villY = ville.pos_y;
	return {maxX: sizeX - villX - 1 , maxY: sizeY - villY, minX: -villX, minY: -villY + 1, x: villX, y: villY }
}
// Función para generar todas las combinaciones posibles
function generateCombinations(arr) {
  const result = [];
  const n = arr.length;
  for (let i = 1; i < (1 << n); i++) {
    const combo = [];
    for (let j = 0; j < n; j++) {
      if (i & (1 << j)) combo.push(arr[j]);
    }
    result.push(combo);
  }
  return result;
}
function searchAvailableObjects(obj, list) {
  const available = [];

  for (const [key, inv] of Object.entries(obj)) {
    const found = list.find(o => o.id === inv.p);
    if (found) {
      available.push({
        key,        // clave original del inventario
        ...inv,     // datos del inventario
        ...found // datos kill_min/kill_max
      });
    }
  }

  return available;
}
// Función para encontrar la combinación más cercana al objetivo totalKills
function findClosestWeaponsCombination(list, totalKills, inv) {
  const combinations = generateCombinations(searchAvailableObjects(inv, list));
  let best = null;
  let differenceMin = Infinity;

  for (const combo of combinations) {
    // Validar que todos los objetos estén en inventario
    const allexist = combo.every(obj =>
      Object.values(inv).some(inv => inv.p === parseInt(obj.id, 10))
    );
    if (!allexist) continue;

    // Calcular promedio conjunto
      
    const chanceKill = (combo.reduce((acc, o) => acc + (o.chance_kill / 100), 0) / combo.length);
    const averageRounded = Math.floor(combo.reduce((acc, o) => acc + ((o.kill_min + o.kill_max) / 2), 0)) * chanceKill;

    const difference = Math.abs(averageRounded - totalKills);
    
    if (difference < differenceMin || 
       (difference === differenceMin && averageRounded <= totalKills)) {
      differenceMin = difference;
      best = { combo, average: averageRounded };
    }
  }

  return best;
}
function logTrace(url, method, body = undefined, status = undefined, result = undefined) {
	if(dataSaved.log == undefined){
		dataSaved.log = {};
	}
	const urlsInvalidLog = ["/jx/beyond/partial/desert/actions", "/jx/beyond/desert/cached"];
	if(method != 'GET' && status >= 200 && status <= 206 && !urlsInvalidLog.includes(url)){
		const currentDate = getFormattedDate();
		dataSaved.log[currentDate] = {
			request: {
				url: url,
				method: method,
				body: body
			}
			//,status: status
			/*
			response: {
				status: status,
				body: result
			}
			*/
		};
		console.log(dataSaved.log[currentDate]);
		
		takeScreenshot(`./debug/${currentDate}.png`);
	}
	//console.log(dataSaved.log[currentDate]);
	//writeJSON(nameFile_dataSaved, dataSaved);
}

function getFormattedDate() {
	const d = new Date();
	
	const yyyy = d.getFullYear();
	const mm = (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1);
	const dd = (d.getDate() < 10 ? '0' : '') + d.getDate();
	
	const hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
	const ii = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
	const ss = (d.getSeconds() < 10 ? '0' : '') + d.getSeconds();
	const millis = (d.getMilliseconds() < 100 ? (d.getMilliseconds() < 10 ? '00' : '0') : '') + d.getMilliseconds();
	
	return `${yyyy}${mm}${dd}_${hh}${ii}${ss}_${millis}`;
}

async function getCurrentCountCitizens() {
	try{
		let count = parseInt((await doAction("/jx/town/citizens", "GET", {})).match(
		  /<span[^>]*class="[^"]*citizen_count[^"]*"[^>]*>(.*?)<\/span>/is
		)?.[1]?.match(/\d+/)?.[0] || '0',10);
		if(count == 0){
			gestHorderData = await getGestHordes();
			if(gestHorderData?.data?.general?.ville?.map_id == lastDataSaved?.idTown) {
				let citoyens = gestHorderData?.data?.carte?.citoyens;
				count = citoyens?.citoyens_dehors?.length + citoyens?.citoyens_ville?.length;
			}
		}
		console.log("citoyens:" + count);
		return count;
	} catch (e){
		return undefined;
	}
}
function parseJsonObject(value) {
    const parsed =
        typeof value === 'string'
            ? JSON.parse(value)
            : value;

    if (
        parsed === null ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
    ) {
        throw new Error('La respuesta no es un objeto JSON');
    }

    return parsed;
}

async function sendTelegramMessage(message) {
  // Crea un contexto HTTP independiente de Playwright
  const apiContext = await request.newContext();
  try {
    const response = await apiContext.post(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        data: {
          chat_id: chatId,
          text: message,
        },
      }
    );
    const body = await response.json();
    if (!response.ok()) {
      throw new Error(`HTTP ${response.status()}: ${body.description || response.statusText()}`);
    }
    console.log('Mensaje enviado con éxito:', body);
    return body;
  } catch (error) {
    console.error('⚠️ Error enviando mensaje a Telegram:', error.message);
    //throw error;
  } finally {
    await apiContext.dispose();
  }
}
function setPlayerInv(playInvTemp){
	if(lastDataSaved.invSize != undefined && lastDataSaved.invSize != 5){
		return;
	}else{
		if(playInvTemp?.target?.size){
			lastDataSaved.invSize = playInvTemp.target.size;
		}else{
			if(!Number.isNaN(Number(playInvTemp))){
				lastDataSaved.invSize = playInvTemp;
			}else{
				lastDataSaved.invSize = 5;
			}
		}
	}
}
async function takeSurvivalFood(currentSaved, inv){
    inv ??= await getInventoryIds();
	await dropPlayerInventory(inv);
	let deseInv = await getDesertInventory(inv);
	let tFood = await searchItemIdInv([currentSaved.startItems.idFood], deseInv);
	let tWater = await searchItemIdInv([currentSaved.startItems.idWater], deseInv);
	if(currentSaved.startItems.idInvFood != undefined && tFood != undefined){
		await moveItem(inv.IdInvDes, inv.IdInvPer, tFood);
		currentSaved.startItems.idInvFood = tFood;
	}
	if(currentSaved.startItems.idInvWater != undefined && tWater != undefined){
		await moveItem(inv.IdInvDes, inv.IdInvPer, tWater);
		currentSaved.startItems.idInvWater = tWater;
	}
}

async function getCurrentCoodinates(){
    const text = await pag.locator('.current-location').textContent();
    if (!text) {
        return undefined;
    }
	//console.log(".current-location: " + text);
    const match = text.match(/(-?\d+)\s*\/\s*(-?\d+)/);
    if (!match) {
        return undefined;
    }
    const x = Number(match[1]);
    const y = Number(match[2]);
	return {x, y}
}

async function tryFixCurrentCoordinates(currentSaved) {
    const currentCoodinates = await getCurrentCoodinates();
	if(currentCoodinates === undefined){
		return;
	}
    const x = currentCoodinates.x;
    const y = currentCoodinates.y;
    for (let i = 0; i < currentSaved.route.way.length; i++) {
        const step = currentSaved.route.way[i];
        if (
            step.x === x &&
            step.y === y &&
            Math.abs(i - currentSaved.route.currentPoss) <= 2
        ) {
            currentSaved.route.currentPoss = i;
            return;
        }
    }
}
function getBuildingsWithDifferentA(data) {
    return data.buildings
        .filter(building => {
            const [x, y] = building.a;
            building.pa = y - x - 1;

            return x > 0 &&
                   x !== y &&
                   !building.t &&
                   building.pa >= 1;
        })
        .sort((a, b) => a.pa - b.pa);
}
async function goBuild(currentPAs){
	if(currentPAs > 0){
		const buildings = getBuildingsWithDifferentA(await doAction("/rest/v1/game/town/core/building/list?completed=1", "GET", {}));
		for (const building of buildings) {
			let action;
			if(building.pa < currentPAs){
				action = await doAction(`/rest/v1/game/town/core/building${building.i}`, "PATCH", { "ap": building.pa});
			}else{
				action = await doAction(`/rest/v1/game/town/core/building${building.i}`, "PATCH", { "ap": currentPAs});
			}
			if(action.error){
				continue;
			}else{
				if(building.pa < currentPAs){
					currentPAs = currentPAs - building.pa;
					if(currentPAs > 0){
						continue;
					}else{
						break;
					}
				}else{
					break;
				}
			}
		}
	}
}
async function asegurarCheckedLi(selector, { timeout = 7000 } = {}) {
  const li = pag.locator(selector).first();
  await li.waitFor({ state: 'visible', timeout });

  const leerEstado = () => li.evaluate(el => {
    // 1) ¿hay un input real dentro?
    const input = el.querySelector('input[type="checkbox"], input[type="radio"]');
    if (input) return input.checked;
    // 2) ¿estado por ARIA (en el li o en un hijo)?
    const aria = el.getAttribute('aria-checked')
      ?? el.querySelector('[aria-checked]')?.getAttribute('aria-checked');
    if (aria != null) return aria === 'true';
    // 3) ¿estado por clase CSS?
    return ['checked', 'is-checked', 'active', 'selected', 'complete', 'completed']
      .some(c => el.classList.contains(c));
  });

  if (await leerEstado()) return true; // ya estaba check → no se toca ✔

  await li.click(); // estaba descheck → marcar

  // Esperar a que el estado cambie de verdad (la UI puede tardar)
  const inicio = Date.now();
  while (!(await leerEstado())) {
    if (Date.now() - inicio > timeout) {
      throw new Error(`El li no quedó marcado tras el clic: ${selector}`);
    }
    await pag.waitForTimeout(100);
  }
  return true;
}

async function updateGestHordesPromise() {
	
	browsergest = await chromium.launch({
		channel: 'msedge',
		headless: true
	});

	const context = await browsergest.newContext();
	
	const page = await context.newPage();

	try {
		lastDataSaved = readJSON(nameFile_lastDataSaved);
		const idTown = lastDataSaved.idTown;
		
		let response;
		const maxIntentos = 2;
		for (let intento = 1; intento <= maxIntentos; intento++) {
			try {
				const ghCookies = await page.context().cookies('https://gesthordes.fr');
				console.log(`GestHordes intento ${intento} | URL:`, page.url(), '| Cookies:', ghCookies.map(c => c.name));

				if (intento === 1) {
					if (!page.url().startsWith('https://gesthordes.fr/')) {
						await page.goto('https://gesthordes.fr/news', { waitUntil: 'domcontentloaded', timeout: 30000 });
					}
					response = await page.evaluate(async (idTown) => {
						const res = await fetch(`https://gesthordes.fr/rest/v1/carte/${idTown}`, {
							method: 'GET',
							credentials: 'include',
							signal: AbortSignal.timeout(15000),
							headers: {
								accept: 'application/json',
								'gh-mapid': String(parseInt(idTown, 10))
							}
						});
						const contentType = res.headers.get('content-type') || '';
						if (!res.ok) {
							const body = await res.text();
							throw new Error(`HTTP ${res.status} (${contentType}) - ${body.slice(0, 200)}`);
						}
						if (!contentType.includes('application/json')) {
							const body = await res.text();
							throw new Error(`Respuesta no JSON (${contentType}) - ${body.slice(0, 200)}`);
						}
						return await res.json();
					}, idTown);
				} else {
					const [intercepted] = await Promise.all([
						page.waitForResponse(
							res => res.url().includes(`/rest/v1/carte/${idTown}`) && res.request().method() === 'GET',
							{ timeout: 20000 }
						),
						page.goto(`https://gesthordes.fr/carte/${idTown}`, {
							waitUntil: 'domcontentloaded',
							timeout: 30000
						})
					]);
					const contentType = intercepted.headers()['content-type'] || '';
					if (!intercepted.ok()) {
						const body = await intercepted.text().catch(() => '');
						throw new Error(`Interceptado HTTP ${intercepted.status()} (${contentType}) - ${body.slice(0, 200)}`);
					}
					response = await intercepted.json();
				}
				
				break; // Salimos del bucle si tuvo éxito
			} catch (error) {
				console.error(`GestHordes intento ${intento}/${maxIntentos} falló:`, error.message);
				if (intento === maxIntentos) {
					throw new Error(`Se agotaron los ${maxIntentos} intentos para ${idTown}. Último error: ${error.message}`);
				}
				// Espera exponencial antes del siguiente intento
				await new Promise(resolve => setTimeout(resolve, 1000 * intento));
			}
		}
		
		// 💡 CONSEJO: Usa coma (,) en lugar de concatenación (+) para ver el objeto completo en consola
		console.log("GestHordes:", response);
		
		writeJSON('data/gestHordes.json', response);
		
	} catch(exception) {
		console.log("No se logró actualizar GestHordes, " + exception.message);
	} finally {
		// Es recomendable cerrar el navegador para evitar fugas de memoria en ejecuciones repetidas
		await browsergest.close();
	}
}
async function sendDebugPhoto(nav){
	console.log("Enviando Foto");
	await nav.screenshot({
		path: 'debug.png',
		fullPage: true
	});

	const form = new FormData();
	
	form.append(
		'photo',
		new Blob([fs.readFileSync('debug.png')]),
		'debug.png'
	);
	
	await fetch(
		`https://api.telegram.org/bot${botToken}/sendPhoto?chat_id=${chatId}`,
		{
			method: 'POST',
			body: form
		}
	);
	console.log("Foto enviada");
}
async function sendGif(path) {
	const form = new FormData();

	const tempFile = `${path}.backup`;

	fs.copyFileSync(path, tempFile);
	
	form.append(
	    'document',
	    new Blob([fs.readFileSync(tempFile)]),
    	'history.gif.backup'
	);
	
	await fetch(
	    `https://api.telegram.org/bot${botToken}/sendDocument?chat_id=${chatId}`,
	    {
	        method: 'POST',
	        body: form
	    }
	);
}
function takeScreenshot(file) {
    if (!fs.existsSync('./debug')) {
        fs.mkdirSync('./debug', { recursive: true });
    }
    screenshotPromise = 
	screenshotPromise.then(() =>
        pag.screenshot({
            path: file,
            fullPage: true
        })
    )
    .then(() => {
        retryPush(file, 4);
    })
	.catch((error) => {console.error(`Error al tomar screenshot de ${file}:`, error);});
}
async function createGifFromPngs(inputDir, outputFile, delay = 250) {
    const files = fs.readdirSync(inputDir)
        .filter(f => f.toLowerCase().endsWith('.png'))
        .sort();

    if (!files.length) {
        throw new Error('No se encontraron PNGs');
    }

    const firstImage = await Jimp.read(
        path.join(inputDir, files[0])
    );

    const width = firstImage.bitmap.width;
    const height = firstImage.bitmap.height;

    const encoder = new GIFEncoder(width, height);

    encoder.start();
    encoder.setRepeat(0);
    encoder.setDelay(delay);
    encoder.setQuality(1);

    const stream = encoder.createReadStream();
    stream.pipe(fs.createWriteStream(outputFile));

    for (const file of files) {
        const image = await Jimp.read(
            path.join(inputDir, file)
        );
		console.log(
		    file,
		    image.bitmap.width,
		    image.bitmap.height
		);
        if (
            image.bitmap.width !== width ||
            image.bitmap.height !== height
        ) {
			image.resize({
			    w: width,
			    h: height
			});
        }

        encoder.addFrame(image.bitmap.data);
    }

    encoder.finish();

    return outputFile;
}






const MIN_RENTABILIDAD = 5; // Porcentaje mínimo para notificar
const DIAS_A_BUSCAR = 15;
const MAX_REINTENTOS = 2; // <--- ESTA VARIABLE FALTABA
const TIEMPO_ESPERA_REINTENTO = 1000; // 5 segundos en milisegundos
// ============================================

async function enviarTelegram(mensaje) {
    return new Promise((resolve, reject) => {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
        const postData = JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: mensaje,
            parse_mode: 'HTML'
        });

        const options = {
            hostname: 'api.telegram.org',
            port: 443,
            path: `/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve(data));
        });

        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

async function obtenerPrecioConPlaywright(context, ticker, intentoActual = 1) {
    let tempPage = null;
    try {
        tempPage = await context.newPage();
        
        // Navegar a la página del ticker (probar stocks y etf)
        const urls = [
            `https://www.nasdaq.com/market-activity/stocks/${ticker.toLowerCase()}`,
            `https://www.nasdaq.com/market-activity/etf/${ticker.toLowerCase()}`
        ];
        
        let cargada = false;
        for (const url of urls) {
            const resp = await tempPage.goto(url, { 
                waitUntil: 'domcontentloaded', 
                timeout: 20000 
            });
            if (resp && resp.status() < 400) { 
                cargada = true; 
                break; 
            }
        }
        if (!cargada) throw new Error('Ninguna URL cargó correctamente');
        
        // ⏳ ESPERAR a que el componente quote-header cargue el precio
        // Buscamos específicamente el precio dentro del quote-header, NO en la watchlist
        await tempPage.waitForFunction((ticker) => {
            // Buscar el componente quote-header
            const quoteHeader = document.querySelector('quote-header');
            if (!quoteHeader) return false;
            
            // Buscar dentro del quote-header o en sus sombras
            const shadowRoot = quoteHeader.shadowRoot;
            if (shadowRoot) {
                const priceEl = shadowRoot.querySelector('[class*="price"], [class*="last"]');
                if (priceEl && priceEl.textContent.trim()) return true;
            }
            
            // Fallback: buscar en el DOM normal pero EXCLUYENDO la watchlist
            const allPrices = document.querySelectorAll('p, span, div');
            for (const el of allPrices) {
                const texto = el.textContent.trim();
                // Verificar que NO esté dentro de la watchlist
                if (el.closest('.watchlist__slides, .watchlist__content')) continue;
                
                if (/^\$?[\d,]+\.\d{1,4}$/.test(texto)) {
                    const val = parseFloat(texto.replace(/[\$,]/g, ''));
                    if (val > 0.5 && val < 500000) return true;
                }
            }
            return false;
        }, { timeout: 10000 }, ticker).catch(() => {
            // Si no encuentra, continuamos con la extracción
        });
        
        // 💰 EXTRAER el precio EXCLUYENDO la watchlist
        const precio = await tempPage.evaluate(() => {
            const candidatos = [];
            
            const recolectar = (root, esWatchlist = false) => {
                for (const el of root.querySelectorAll('*')) {
                    const txt = (el.textContent || '').trim();
                    
                    // Si es un elemento hoja con formato de precio
                    if (txt && /^\$?[\d,]+\.\d{1,4}$/.test(txt) && el.children.length === 0) {
                        const val = parseFloat(txt.replace(/[\$,]/g, ''));
                        if (val > 0.5 && val < 500000) {
                            // Si NO está en la watchlist, es candidato válido
                            if (!esWatchlist && !el.closest('.watchlist__slides, .watchlist__content')) {
                                const decimales = (txt.split('.')[1] || '').length;
                                candidatos.push({ val, decimales, texto: txt });
                            }
                        }
                    }
                    
                    // Recursividad en Shadow DOM
                    if (el.shadowRoot) {
                        const esWL = el.classList?.contains('watchlist__content') || false;
                        recolectar(el.shadowRoot, esWL);
                    }
                }
            };
            
            recolectar(document);
            
            if (candidatos.length === 0) return null;
            
            // Ganador: el candidato con más decimales (precio real vs ejes del gráfico)
            candidatos.sort((a, b) => b.decimales - a.decimales);
            return candidatos[0].val;
        });
        
        await tempPage.close();
        tempPage = null;
        
        if (precio !== null && !isNaN(precio)) {
            console.log(`  ✅ ${ticker}: $${precio}`);
            return precio;
        }
        
        throw new Error('Precio no encontrado (excluyendo watchlist)');
        
    } catch (error) {
        if (tempPage) await tempPage.close().catch(() => {});
        
        if (intentoActual < MAX_REINTENTOS) {
            console.log(`  ⏳ ${ticker}: Intento ${intentoActual}/${MAX_REINTENTOS} falló (${error.message}). Esperando 5s...`);
            await new Promise(r => setTimeout(r, TIEMPO_ESPERA_REINTENTO));
            console.log(`  🔄 ${ticker}: Reintentando (${intentoActual + 1}/${MAX_REINTENTOS})...`);
            return obtenerPrecioConPlaywright(context, ticker, intentoActual + 1);
        }
        console.log(`  ❌ ${ticker}: No se pudo obtener el precio después de ${MAX_REINTENTOS} intentos.`);
        return null;
    }
}
const MESES_ABREV = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

async function seleccionarFecha(page, fechaObj) {
    const ariaLabel = fechaObj.toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
    });

    // 1. Intentar en la time-belt (solo 7 días)
    const botonTimeBelt = page.locator(`.time-belt__item[aria-label*="${ariaLabel}"]`);
    if (await botonTimeBelt.count() > 0) {
        await botonTimeBelt.first().click();
        await page.waitForTimeout(2500);
        return true;
    }

    // 2. Abrir el date-picker
    await page.locator('.date-picker__toggle').click();
    await page.waitForSelector('.date-picker__calendar', { state: 'visible', timeout: 5000 });

    // 3. Navegar al mes/año correcto usando .date-picker__arrow--next / --prev
    const mesAbrev = MESES_ABREV[fechaObj.getMonth()];
    const anioObjetivo = fechaObj.getFullYear();

    for (let i = 0; i < 24; i++) {
        // El título tiene formato: <span>Dec</span>2026
        const titulo = await page.locator('.date-picker__month-year').textContent();
        const mesActual = titulo.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/)?.[0];
        const anioActual = parseInt(titulo.match(/(\d{4})/)?.[1]);

        if (mesActual === mesAbrev && anioActual === anioObjetivo) break;

        // Determinar dirección: ¿adelantar o retroceder?
        const idxActual = MESES_ABREV.indexOf(mesActual);
        const idxObjetivo = MESES_ABREV.indexOf(mesAbrev);
        const vaAdelante = (anioActual < anioObjetivo) || (anioActual === anioObjetivo && idxActual < idxObjetivo);

        const boton = vaAdelante
            ? page.locator('.date-picker__arrow--next')
            : page.locator('.date-picker__arrow--prev');
        await boton.click();
        await page.waitForTimeout(400);
    }

    // 4. Clic en el día exacto
    const enlaceDia = page.locator(`.ui-datepicker-calendar a[aria-label="${ariaLabel}"]`);
    if (await enlaceDia.count() === 0) {
        console.log(`  ⚠️ Fecha no disponible: ${ariaLabel}`);
        return false;
    }
    await enlaceDia.click();
    await page.waitForTimeout(2500);
    return true;
}

async function extraerDatosDePagina(page) {
    return await page.evaluate(() => {
        function buscarEnTodoElDOM(root, selector) {
            let resultados = [];
            if (root.querySelectorAll) {
                root.querySelectorAll(selector).forEach(el => resultados.push(el));
                root.querySelectorAll('*').forEach(el => {
                    if (el.shadowRoot) resultados = resultados.concat(buscarEnTodoElDOM(el.shadowRoot, selector));
                });
            }
            return resultados;
        }
        const celdas = buscarEnTodoElDOM(document, 'div[part="table-cell"]');
        const datos = [];
        const total = Math.floor(celdas.length / 8);
        for (let i = 0; i < total; i++) {
            const b = i * 8;
            const ticker = celdas[b].textContent.trim();
            const dividendo = celdas[b + 5].textContent.trim();
            if (ticker && ticker.length <= 6 && /^[A-Z.]+$/.test(ticker)) {
                datos.push({ Ticker: ticker, DividendoPropuesto: parseFloat(dividendo) || 0 });
            }
        }
        return datos;
    });
}



test('dividendos', async ({ page, context }) => {
    test.setTimeout(60*60*1000);
    console.log('🚀 Iniciando scraper (15 días con date-picker + Shadow DOM)...');
    const resultados = [];

    try {
        await page.goto('https://www.nasdaq.com/market-activity/dividends', {
            waitUntil: 'domcontentloaded', timeout: 60000
        });
        await page.waitForSelector('.time-belt__item', { state: 'visible', timeout: 30000 });
        await page.waitForTimeout(3000);

        const fechas = [];
        const hoy = new Date();
        for (let i = 0; i < DIAS_A_BUSCAR; i++) {
            const d = new Date(hoy);
            d.setDate(hoy.getDate() + i);
            fechas.push(d);
        }

        for (let i = 0; i < fechas.length; i++) {
            const f = fechas[i];
            const label = f.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
            console.log(`\n📆 [${i + 1}/${fechas.length}] ${label}`);

            const ok = await seleccionarFecha(page, f);
            if (!ok) continue;

            await page.waitForTimeout(1500);
            const datosDia = await extraerDatosDePagina(page);
            console.log(`  ✅ ${datosDia.length} acciones`);

            const fechaCorta = f.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            for (const d of datosDia) {
                resultados.push({
                    Fecha: fechaCorta, Ticker: d.Ticker,
                    DividendoPropuesto: d.DividendoPropuesto,
                    PrecioActual: null, Rentabilidad: null
                });
            }
            await page.waitForTimeout(500);
        }

        console.log(`\n💰 Consultando precios...`);
        const tickersUnicos = [...new Set(resultados.map(r => r.Ticker))];
        const cache = {};
        const fallidos = [];

        for (let i = 0; i < tickersUnicos.length; i++) {
            const t = tickersUnicos[i];
            console.log(`📈 ${t} (${i + 1}/${tickersUnicos.length})`);
            const p = await obtenerPrecioConPlaywright(context, t);
            cache[t] = p;
            if (p === null) fallidos.push(t);
            else console.log(`  ✅ ${t}: $${p}`);
            await new Promise(r => setTimeout(r, 400));
        }

        for (const item of resultados) {
            const p = cache[item.Ticker];
            if (p && item.DividendoPropuesto > 0) {
                item.PrecioActual = p;
                item.Rentabilidad = (item.DividendoPropuesto / p) * 100;
            }
        }

        const oportunidades = resultados.filter(r => r.Rentabilidad >= MIN_RENTABILIDAD);

        console.log(`\n✅ Completado. Analizadas: ${resultados.length} | Oportunidades ≥${MIN_RENTABILIDAD}%: ${oportunidades.length}`);
        if (fallidos.length) console.log(`⚠️ Sin precio: ${fallidos.join(', ')}`);

        let msg = '';
        if (oportunidades.length > 0) {
            msg = `<b>🚨 OPORTUNIDADES DE DIVIDENDOS (15 días)</b>\n\n`;
            msg += `Se encontraron <b>${oportunidades.length}</b> acciones con rentabilidad ≥ ${MIN_RENTABILIDAD}%\n\n`;
            for (const op of oportunidades) {
                msg += `<b>${op.Ticker}</b>\n📅 ${op.Fecha}\n💰 Div: $${op.DividendoPropuesto.toFixed(2)}\n💵 Precio: $${op.PrecioActual.toFixed(2)}\n📈 Rent: <b>${op.Rentabilidad.toFixed(2)}%</b>\n\n`;
            }
        } else {
            msg = `<b>📊 REPORTE (15 días)</b>\n\nSin oportunidades ≥ ${MIN_RENTABILIDAD}%.\n📊 Analizadas: ${resultados.length}\n`;
        }
        if (fallidos.length) msg += `\n<i>⚠️ ${fallidos.length} tickers sin precio.</i>\n`;
        msg += `\n<i>${new Date().toLocaleString('es-ES')}</i>`;

        await enviarTelegram(msg);
        console.log('✅ Notificación enviada.');

    } catch (error) {
        console.error('❌ Error:', error);
        try {
            await enviarTelegram(`<b>❌ ERROR</b>\n\n${error.message}\n\n<i>${new Date().toLocaleString('es-ES')}</i>`);
        } catch (e) {}
    }
});




