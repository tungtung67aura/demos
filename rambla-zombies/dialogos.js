// v12 · Diálogos de la gente del barrio. Cada charla se arma según el estado (día, noche, lo que ya hiciste, lo que tenés)
// y cada opción tiene consecuencias de verdad: plata, vida, munición, pistas, zonas marcadas en el mapa, gente que se va,
// que se convierte, que te dispara o que se sube al furgón con vos.
// dialogo(n, G) -> { linea, opciones: [{ t, f, no, nota }] }. f() devuelve: string (responde y sigue la charla), 'fin' o 'trueque'.

const uno = a => a[Math.floor(Math.random() * a.length)];
export function estadoDe(G, id) { const R = G.R; R.gente = R.gente || {}; return R.gente[id] || (R.gente[id] = { rep: 0, charlas: 0 }); }

const RUMORES = [
  ['dep', 'En el depósito de la aduana hay de todo. Y de los malos también: uno grandote que no se cae ni con la escopeta. Te lo marco.'],
  ['plaza', 'La plazoleta de noche se llena. De día están tirados, pero si te ven se levantan todos juntos. Te la marco en el mapa.'],
  ['poli', 'En la policlínica quedaron encerrados un par. La llave la tenía Marta, la de la farmacia, en el cajón del mostrador.'],
  ['alcan', 'Las tapas de alcantarilla: de noche salen de ahí. Si escuchás el ruido de la tapa, andate para el otro lado.']
];

export function dialogo(n, G) {
  const E = estadoDe(G, n.id), R = G.R, d = n.def, op = [];
  const fin = (t = 'Chau.') => op.push({ t, f: () => 'fin' });
  let linea = '';
  switch (n.id) {
    case 'ruben': {
      linea = G.noche ? '¿Qué hacés afuera a esta hora, botija? Pasá rápido que se pone feo.' : E.charlas ? uno(['¿Otra vez vos? Bien, me gusta la clientela fiel.', 'Decime qué precisás, que acá no se regala nada… casi nada.']) : '¿Qué hacés, botija? Acá no entran ni los finados ni los de la DGI. Tengo de todo, pero fiado no, eh.';
      op.push({ t: '🛒 Ver qué tenés', f: () => 'trueque' });
      const rum = RUMORES.find(r => !(R.rumores || []).includes(r[0]));
      if (rum && E.dRum !== G.dia) op.push({ t: '¿Qué se sabe del barrio?', f: () => { R.rumores = (R.rumores || []).concat(rum[0]); E.dRum = G.dia; G.revelar(rum[0]); return rum[1]; } });
      if (!E.fiado) op.push({ t: '¿Me fiás un mate?', f: () => { if (E.rep >= 2) { E.fiado = true; R.mates++; G.aviso('+1 mate'); return 'Por ser vos, uno. Pero que no se entere nadie, que se me llena el kiosco de vivos.'; } E.rep -= 0; return 'Fiado no, botija. Hacete fama de buen cliente y después hablamos.'; } });
      fin(); break;
    }
    case 'negra': {
      linea = G.noche ? 'Shh. De noche el patio se defiende solo, mi amor, pero no hagas ruido.' : E.charlas ? 'Volviste. Los que vuelven son los que se cuidan.' : 'Al patio no se meten, mi amor. Por las escaleras se caen solitos. ¿Qué precisás?';
      op.push({ t: '🛒 Ver qué tenés', f: () => 'trueque' });
      if (!E.azotea) op.push({ t: '¿Cómo aguantás acá?', f: () => { E.azotea = true; G.pista('obdulio'); return 'Por arriba, mi amor. Desde la azotea de los Méndez se ve todo el barrio, y ahí no suben. Subí por la escalera de hierro, al lado de la casa. Y fijate al lado de la antena, que el Obdulio dejó algo.'; } });
      if (R.mates > 0 && !E.mate) op.push({ t: 'Te convido un mate (−1 🧉)', f: () => { R.mates--; E.mate = true; E.rep += 2; G.darLanz('molotov', 1); G.aviso('La Negra te regala una molotov'); return 'Ay, qué amoroso. Tomá, una de las mías, de grappa de la buena. Para cuando te quieran morder.'; } });
      fin(); break;
    }
    case 'pocho': {
      linea = E.charlas ? 'Pasame la llave del 13… ah, sos vos. ¿Qué precisás?' : 'La F-100 no arranca pero el taller anda. Traeme chatarra y te armo lo que quieras.';
      op.push({ t: '🛒 Ver qué tenés', f: () => 'trueque' });
      if (E.dArreglo !== G.dia) op.push({ t: 'Cargame los cargadores (2 chatarra)', no: G.chatarra() < 2, nota: 'balas para todas tus armas', f: () => { G.gastarChatarra(2); E.dArreglo = G.dia; G.darBalas(3); return 'Listo, te los dejé llenos y aceitados. Mañana pasá de nuevo que algo más te hago.'; } });
      if (!E.f100) op.push({ t: '¿Y la F-100 anda?', f: () => { E.f100 = true; return 'Andar, anda. Arrancar, no. El día que arranque me llevo a todo el barrio en la caja, como en el carnaval del 89.'; } });
      fin(); break;
    }
    case 'chela': {
      linea = E.charlas ? 'Ay, m\'hijo, ¿comiste algo? Estás flaquito.' : 'Ay, m\'hijo, menos mal que no sos uno de esos. Sentate un ratito conmigo.';
      op.push({ t: '📦 Lo de Brian / ver qué tiene', f: () => 'trueque' });
      if (E.dTortas !== G.dia) op.push({ t: '¿Está bien, doña?', f: () => { E.dTortas = G.dia; G.curar(30); return 'Bien, bien, con las rodillas como siempre. Tomá, una torta frita que me quedó. Comé que se enfría. (+30 de vida)'; } });
      if (R.mates > 0 && !E.yerba) op.push({ t: 'Le traje yerba (−1 🧉)', f: () => { R.mates--; E.yerba = true; E.rep += 2; G.pista('radio'); G.darPlata(40); return 'Dios te bendiga. Escuchame: los Méndez tenían una radio a pilas, debajo de la cama. Por ahí sabés algo del furgón. Y tomá esto para el camino.'; } });
      fin('Me voy, doña. Cuídese.'); break;
    }
    case 'facu': {
      linea = E.charlas ? '¿Viste a mi viejo? Es alto, tiene una campera de Nacional…' : '¡Shhh! Si gritás vienen. Estoy esperando a mi viejo acá atrás de la barricada. ¿Vos sos bueno, no?';
      op.push({ t: '⚽ Lo de la pelota / ver qué tiene', f: () => 'trueque' });
      if (!E.visto) op.push({ t: '¿Qué viste desde acá?', f: () => { E.visto = true; G.revelar('refuerzos'); return 'De noche salen de las alcantarillas, de las tapas redondas. Las conté todas, te las marco. Y por el portón del fondo también entran.'; } });
      if (!E.alfajor) op.push({ t: 'Tomá un alfajor ($10)', no: G.pesos() < 10, f: () => { G.gastar(10); E.alfajor = true; E.rep += 2; G.pista('tano'); return '¡Un Portezuelo! Gracias. Te cuento un secreto: el Tano escondía una escopeta en la trastienda del kiosco, abajo de unas chapas.'; } });
      fin('Quedate acá, Facu. Ya vuelvo.'); break;
    }
    case 'marta': {
      if (E.estado === 'curada') {
        linea = E.charlas > 1 ? 'Gracias a vos estoy parada. ¿Qué precisás?' : 'Me salvaste. No era mordida, era un vidrio. Lo que tengo es tuyo, a precio de costo.';
        op.push({ t: 'Botiquín (+50 de vida)', nota: '$30', no: G.pesos() < 30, f: () => { G.gastar(30); G.curar(50); return 'Ahí tenés. Apretá fuerte y no lo mires.'; } });
        op.push({ t: 'Vendas y yerba (+1 🧉)', nota: '$20', no: G.pesos() < 20, f: () => { G.gastar(20); R.mates++; return 'Un mate cura más que cualquier remedio. Casi.'; } });
        if (!E.llave) op.push({ t: '¿Y la policlínica?', f: () => { E.llave = true; G.llave('llave-poli'); return 'Tomá la llave. La tenía en el cajón. Adentro quedaron dos enfermeros… ya no son ellos. Entrá con cuidado.'; } });
        fin(); break;
      }
      linea = E.charlas ? 'Volviste… pensé que me dejabas. Me duele mucho.' : '¡No dispares! No estoy mordida, te lo juro… es un vidrio. Me corté con la vidriera cuando entraron. No llego al botiquín.';
      op.push({ t: 'Curarla (−1 🧉 o $25)', no: R.mates < 1 && G.pesos() < 25, f: () => { if (R.mates > 0) R.mates--; else G.gastar(25); E.estado = 'curada'; n.pose = 'parado'; n.def.rol = 'comerciante'; E.rep += 3; G.sonido('objetivo'); G.mensaje('Marta se salvó', 'Ahora te vende botiquines a precio de costo'); return 'Ay… gracias. Ya está, ya para. Dejame que me levanto. Lo que tenga en la farmacia es tuyo, a precio de costo.'; } });
      op.push({ t: '¿Qué pasó acá?', f: () => 'Entraron como diez, por la vidriera. Don Julio, el de la policlínica, vino a buscar vendas y lo mordieron en la puerta. La llave de la policlínica… la tengo yo.' });
      op.push({ t: 'No puedo ayudarte ahora', f: () => { E.dejada = E.dejada || G.dia; return 'Está bien… no tardes. Si mañana no volvés, no me esperes. Cerrá la puerta al salir.'; } });
      fin('Ya vuelvo.'); break;
    }
    case 'walter': {
      if (E.estado === 'echado' && E.dEchado === G.dia) { linea = '¡Te dije que te fueras! Volvé mañana, si es que llegás.'; fin('Me voy.'); break; }
      if (!E.estado || E.estado === 'echado') {
        linea = E.estado === 'echado' ? 'Vos otra vez. Hablá despacio y con las manos quietas.' : '¡Quieto ahí! Mostrame los brazos. ¿Estás mordido? Un paso más y te vuelo.';
        op.push({ t: 'Tranquilo, estoy limpio', f: () => { E.estado = 'tranqui'; n.apunta = 0; return 'Bueno… bueno. Perdoná, pero ya entró uno que decía lo mismo. Soy Walter. Si tenés chatarra o plata, cambiamos.'; } });
        const pesada = ['escopeta', 'recortada', 'fal', 'rifle', 'metralleta'].includes(G.armaActual());
        op.push({ t: 'Bajá eso o te bajo yo', f: () => {
          if (pesada) { E.estado = 'tranqui'; E.respeto = true; n.apunta = 0; E.rep += 1; return 'Epa… ta, ta. Con ese fierro no discuto. Bajo la escopeta. Para vos, todo con descuento.'; }
          E.estado = 'echado'; E.dEchado = G.dia; G.disparoNpc(n, 14); return '¡Te avisé! El próximo no es al aire. Rajá de mi ferretería.';
        } });
        fin('Me voy.'); break;
      }
      const des = E.respeto ? 0.8 : 1, p1 = Math.round(30 * des), p2 = Math.round(25 * des);
      linea = E.charlas > 2 ? 'Pasá, pasá. ¿Qué cambiamos hoy?' : 'El machete llevátelo, a mí no me sirve. ¿Qué cambiamos?';
      op.push({ t: 'Chatarra por balas (2 chatarra)', no: G.chatarra() < 2, f: () => { G.gastarChatarra(2); G.darBalas(2); return 'Balas sueltas, de todos los calibres. Fijate cuál te entra.'; } });
      op.push({ t: 'Tablas y clavos (+2 vallas)', nota: '$' + p1, no: G.pesos() < p1, f: () => { G.gastar(p1); G.darChatarra(2); return 'Para trancar una puerta alcanza. Para trancar a uno de esos, no.'; } });
      op.push({ t: 'Cartuchos de escopeta', nota: '$' + p2, no: G.pesos() < p2, f: () => { G.gastar(p2); G.darBalasArma('escopeta', 8); G.darBalasArma('recortada', 4); return 'Ocho cartuchos del doce. Los últimos que me quedan de la temporada de caza.'; } });
      fin(); break;
    }
    case 'silvia': {
      if (E.estado === 'furgon') { linea = 'Estamos listos. Cuando arranque el furgón, los gurises van adelante.'; fin('Ya casi.'); break; }
      linea = E.comida ? 'Gracias por lo de antes. Los gurises durmieron por primera vez en días.' : E.charlas ? '¿Conseguiste algo para comer? Lucía no para de llorar.' : 'Pasá, pasá y cerrá. Somos tres: yo y dos de cuarto. Sus padres no vinieron a buscarlos. No tenemos nada para comer.';
      if (!E.comida) op.push({ t: 'Darles comida (−1 🧉 o $20)', no: R.mates < 1 && G.pesos() < 20, f: () => { if (R.mates > 0) R.mates--; else G.gastar(20); E.comida = true; E.rep += 3; G.darPlata(60); return 'Dios… gracias. Tomá, la plata de la cantina, la directora la guardaba atrás del pizarrón. A nosotros no nos sirve. ($60)'; } });
      if (G.piezas() >= 2 && E.estado !== 'furgon') op.push({ t: 'Vengan conmigo al furgón del Flaco', f: () => { if (!E.comida) return 'Con la panza vacía no llegan ni a la esquina. Primero algo para comer, por favor.'; E.estado = 'furgon'; G.mensaje('La maestra y los gurises', 'Te esperan en el portón norte. Se van con vos.'); G.mudarAlFurgon(['silvia', 'lucia', 'mateo']); return 'Agarramos las mochilas y vamos. Gurises, de la mano y calladitos.'; } });
      op.push({ t: '¿Por qué se quedaron?', f: () => 'Porque la escuela es lo único que conocen. Y porque las rejas aguantan. Si el furgón del Flaco sale, nos vamos con vos, ¿sí?' });
      fin(); break;
    }
    case 'lucia': linea = uno(['¿Vos sos policía? Mi papá es policía. Bueno, era.', 'La maestra dice que no hay que mirar por la ventana. Yo miro igual.', '¿Tenés un alfajor? Uno chiquito.']); fin('Chau, Lucía.'); break;
    case 'mateo': linea = uno(['Yo no tengo miedo. Bueno, un poquito.', 'Dibujé a los zombis. ¿Querés ver? Este sos vos.', 'Mi abuela hace tortas fritas. Doña Chela. ¿La conocés?']); fin('Chau, Mateo.'); break;
    case 'ferreira': {
      linea = E.charlas ? 'Cabo Ferreira, sigo de guardia. ¿Novedades?' : 'Seccional Décima. Cabo Ferreira. Quedé solo, la radio no contesta nadie. ¿Vos de dónde saliste?';
      if (!E.mapa) op.push({ t: '¿Qué sabe de la zona?', f: () => { E.mapa = true; G.revelar('todo'); return 'Te marco en el mapa dónde se juntan: la plazoleta, el depósito y la policlínica. Y las alcantarillas, que de noche escupen finados. No vayas a las tres de noche.'; } });
      if (!E.mision) op.push({ t: '¿Precisa algo?', f: () => { E.mision = 'activa'; E.base = G.bajas(); G.aviso('Misión: limpiá 6 zombis'); return 'Que me limpies la cuadra. Seis finados menos y te doy el chaleco del sargento. A él ya no le sirve.'; } });
      else if (E.mision === 'activa') { const k = G.bajas() - E.base; if (k >= 6) op.push({ t: 'Ya limpié la cuadra', f: () => { E.mision = 'hecha'; G.blindaje(50); G.sonido('victoria'); G.mensaje('Misión cumplida', 'El cabo Ferreira: chaleco antibalas (+50)'); return 'Bien ahí. Tomá el chaleco. Y si ves al sargento… ya sabés qué hacer.'; } }); else op.push({ t: `La cuadra (${k}/6)`, f: () => 'Todavía quedan. Seis, te dije. Cuento desde la ventana.' }); }
      op.push({ t: 'Balas de 9 mm', nota: '$20', no: G.pesos() < 20, f: () => { G.gastar(20); G.darBalasArma('pistola', 24); G.darBalasArma('metralleta', 30); return 'Del armero de la seccional. No me firmes nada, total ya no hay jefatura.'; } });
      fin(); break;
    }
    case 'tito': { // trueque: la plata ya no vale, se cambia una cosa por otra (hasta 4 cambios por día)
      if (E.estado === 'echado') { linea = 'Ya te dije. Acá no entrás más. Andá a robarle a otro.'; fin('Me voy.'); break; }
      linea = G.noche ? 'De noche no abro… ah, sos vos. Pasá rápido y trabá.' : E.charlas ? uno(['¿Qué traés hoy?', 'Lo justo por lo justo, como siempre.']) : 'Pasá y cerrá. Plata no quiero, ¿para qué? Ahora se cambia: vos traés, yo te doy.';
      if (E.hoy !== G.dia) { E.hoy = G.dia; E.n = 0; }
      const lleno = E.n >= 4, cambio = f => () => { E.n++; E.rep++; return f(); };
      op.push({ t: '3 chatarra → 1 mate', nota: lleno ? 'mañana' : '', no: lleno || G.chatarra() < 3, f: cambio(() => { G.gastarChatarra(3); R.mates++; G.aviso('+1 mate'); return 'Con esto tranco la persiana del fondo. Tomá, yerba Canarias, de la buena.'; }) });
      op.push({ t: '1 molotov → 2 mates', nota: lleno ? 'mañana' : '', no: lleno || G.lanz('molotov') < 1, f: cambio(() => { G.darLanz('molotov', -1); R.mates += 2; G.aviso('+2 mates'); return 'Por si se me meten. Dos mates, y no me mires así, que es un buen negocio.'; }) });
      op.push({ t: '2 mates → curarte (+50 ❤)', nota: lleno ? 'mañana' : '', no: lleno || R.mates < 2, f: cambio(() => { R.mates -= 2; G.curar(50); G.aviso('+50 de vida'); return 'Agua oxigenada, gasa y un trago de caña. Quedás como nuevo… bueno, casi.'; }) });
      if (!E.libreta) op.push({ t: '¿Y la libreta de fiado?', f: () => { E.libreta = true; G.revelar('alcan'); return 'El Flaco me debe la nafta del furgón. Y te digo otra: las tapas de alcantarilla de Soriano y de San José están sueltas. De noche salen de ahí. Te las marco.'; } });
      op.push({ t: 'Dame todo, viejo', f: () => {
        E.estado = 'echado'; E.rep = -5;
        if (['escopeta', 'recortada', 'fal', 'metralleta', 'rifle'].includes(G.armaActual())) { R.mates += 2; E.caja = true; G.aviso('+2 mates · la caja del mostrador queda libre'); return 'Tranquilo, tranquilo… Tomá, dos mates, y la caja está en el mostrador, llevatela. Y no vuelvas nunca más, ¿me oíste? Nunca más.'; }
        return '¿Con ese juguete me venís a asaltar? Fuera de mi almacén. Y no vuelvas.';
      } });
      fin(); break;
    }
    case 'nati': { // alguien que necesita ayuda: el asma, el remedio está en la farmacia (si Marta vive)
      const M = (R.gente || {}).marta || {};
      if (E.estado === 'pedido' && G.dia - E.dPedido >= 2) E.estado = 'grave';
      if (E.estado === 'ayudada') {
        linea = uno(['Gracias otra vez. Mi viejo no para de hablar de vos.', 'Desde la ventanita veo todo. Si querés te cuento.']);
        if (E.dVista !== G.dia) op.push({ t: '¿Viste algo desde la ventana?', f: () => { E.dVista = G.dia; G.revelar(['plaza', 'dep', 'poli'][G.dia % 3]); return 'Anoche pasaron muchos para el lado de ' + ['la plaza', 'el depósito', 'la policlínica'][G.dia % 3] + '. Te lo marco, no vayas por ahí sin balas.'; } });
        fin(); break;
      }
      linea = E.estado === 'grave' ? '(respira con silbido) …no… no llego… el paf…' : E.estado === 'pedido' ? '¿Lo conseguiste? Es un paf azul, en la farmacia de Marta, en el callejón.' : 'Shh… ¿sos de verdad? Mi viejo es Rubén, el de afuera. No puedo salir: me agarra el asma y se me terminó el remedio.';
      if (!E.estado) op.push({ t: 'Te consigo el remedio', f: () => { E.estado = 'pedido'; E.dPedido = G.dia; return 'Es un paf azul. Está en la farmacia de Marta, en el callejón de la policlínica. Por favor… no le digas a mi viejo que salí a buscarlo ayer.'; } });
      if (E.estado === 'pedido' || E.estado === 'grave') op.push({ t: 'Te traje el remedio', nota: M.estado === 'curada' ? '$15 en lo de Marta' : 'curá a Marta primero', no: M.estado !== 'curada' || G.pesos() < 15, f: () => {
        G.gastar(15); const tarde = E.estado === 'grave'; E.estado = 'ayudada'; E.rep += 3;
        const Ru = estadoDe(G, 'ruben'); Ru.rep = (Ru.rep || 0) + 3; G.darLanz('molotov', 2); G.aviso('Nati te da 2 molotov · Rubén te fía');
        return (tarde ? 'Uf… justo… un día más y no la contaba. ' : '') + '¡Gracias! Tomá, mi viejo guarda estas abajo del mostrador. Y decile que te fíe, que yo le digo.';
      } });
      fin(); break;
    }
    case 'iglesias': { // atrapado: se rescata limpiando la policlínica; después cura y te sube la vida
      const quedan = G.deLocalVivos('policlinica');
      if (E.estado === 'rescatado') {
        linea = uno(['El consultorio está abierto para el que lo precise.', 'Sentate que te reviso. Esa mordida no es, ¿no? Bien.']);
        if (E.dCura !== G.dia) op.push({ t: 'Curame (−1 🧉)', no: R.mates < 1, f: () => { R.mates--; E.dCura = G.dia; G.curar(200); G.blindaje(20); G.aviso('Vida llena · +20 de blindaje'); return 'Listo. Puntos, vendaje y una inyección que no te voy a decir de qué es.'; } });
        if (!E.lore) op.push({ t: '¿Qué es esto, doctor?', f: () => { E.lore = true; return 'Empezó con fiebre y mordidas en el puerto. A las seis horas no tenían pulso y caminaban. No es un virus que yo conozca. Lo único seguro: la cabeza. Siempre la cabeza.'; } });
        fin(); break;
      }
      if (quedan > 0) { linea = '¡Cerrá esa puerta! Quedan ' + quedan + ' allá adentro… eran mis pacientes. Si los sacás de encima, te debo la vida.'; fin('Aguantá, ya vengo.'); break; }
      linea = '¿Ya está? ¿Se terminaron? Dios mío… Soy Iglesias, el médico de guardia. Tres días acá metido.';
      op.push({ t: 'Ya pasó. ¿Estás bien?', f: () => { E.estado = 'rescatado'; E.rep += 4; G.vidaMax(20); G.aviso('+20 de vida máxima'); G.sonido('objetivo'); return 'Gracias a vos. Dejame que te ponga un refuerzo… listo, eso te va a hacer aguantar más. Me quedo acá: si te lastiman, vení.'; } });
      fin(); break;
    }
    case 'hacha': { // dilema: adentro está el Beto, su cuñado, convertido. Qué hacés con él (y si le preguntás antes) cambia todo
      const beto = G.deLocalVivos('boliche') > 0;
      const opsAmigo = () => {
        if (E.dBot !== G.dia) op.push({ t: 'Pasame una botella', nota: 'molotov gratis, 1 por día', f: () => { E.dBot = G.dia; G.darLanz('molotov', 1); return 'Llevá. Con el trapo bien metido, eh, que si no te explota en la mano.'; } });
        if (E.dGrappa !== G.dia) op.push({ t: 'Una grappa miel (+25 de vida)', f: () => { E.dGrappa = G.dia; G.curar(25); return 'Salud. Por el Beto.'; } });
        if (!(R.rumores || []).includes('plaza')) op.push({ t: '¿Qué viste desde acá?', f: () => { R.rumores = (R.rumores || []).concat('plaza'); G.revelar('plaza'); return 'La plazoleta. De día parecen muertos de verdad, tirados en el pasto. Pero cuando uno se levanta, se levantan todos. Te la marco.'; } });
      };
      if (beto) {
        linea = E.pedido ? uno(['¿Y? ¿Ya está? …No, todavía se le oye. Andá, por favor.', 'Cada vez que golpea la puerta de la cocina me tomo otro trago.'])
          : E.charlas ? 'Seguís acá. Yo también. No me puedo ir y dejarlo así.'
          : 'No entres, botija. Adentro está el Beto, en la cocina. Era mi parrillero… mi cuñado. Lo mordieron el martes y lo encerré yo. Desde entonces estoy acá afuera, con esta.';
        if (!E.pedido) op.push({ t: 'Yo me encargo del Beto', f: () => { E.pedido = true; E.rep += 1; return 'Hacelo rápido. En la cabeza, que no sufra. Y después vení, que te pago con lo que me queda.'; } });
        if (!E.porque) op.push({ t: '¿Y por qué no lo hacés vos?', f: () => { E.porque = true; return 'Porque le hice de padrino al gurí. Porque todavía tiene puesto el delantal que le regaló mi hermana. No puedo, loco. No puedo.'; } });
      } else if (!E.estado) {
        if (E.pedido) {
          E.estado = 'amigo'; E.rep += 3; G.darLanz('molotov', 3); G.aviso('El Hacha te da 3 molotov'); G.sonido('objetivo');
          linea = '…Gracias. De verdad. Tomá, las tres últimas que armé, de grappa miel. Y la barra es tuya: una botella por día no te la cobra nadie.'; opsAmigo();
        } else {
          E.estado = 'dolido'; E.rep -= 3;
          linea = '¿Lo mataste? ¿Sin decirme nada? ¡Era el Beto, loco! Era mi cuñado… por lo menos me hubieras preguntado.';
        }
      } else if (E.estado === 'dolido') {
        linea = uno(['No tengo nada para hablar con vos.', 'Ya sé que no era él. Igual duele, ¿entendés?']);
        op.push({ t: 'Botella de grappa ($25)', nota: 'molotov', no: G.pesos() < 25 || E.dBot === G.dia, f: () => { G.gastar(25); E.dBot = G.dia; G.darLanz('molotov', 1); return 'Veinticinco. A vos no te hago precio.'; } });
        if (R.mates > 0) op.push({ t: 'Tomá un mate. Perdoná (−1 🧉)', f: () => { R.mates--; E.estado = 'amigo'; E.rep += 2; return '…Ta. Tenías razón, ya no era él. Ya me lo había dicho el Chueco. Pasá cuando quieras.'; } });
      } else {
        linea = uno(['El boliche está cerrado, pero para vos siempre hay.', 'Le hice una cruz al Beto atrás, en el patio. Gracias otra vez.', '¿Una grappita? Para el frío y para el miedo.']);
        opsAmigo();
      }
      fin(beto ? 'Ya vuelvo.' : 'Chau, Hacha.'); break;
    }
    case 'chueco': {
      if (E.estado === 'amigo') {
        linea = 'Qué hacés, socio. Lo que conseguí por ahí está a la venta.';
        op.push({ t: 'Balas de revólver', nota: '$15', no: G.pesos() < 15, f: () => { G.gastar(15); G.darBalasArma('revolver', 12); return 'Doce. No preguntes de dónde.'; } });
        if (!E.valija) op.push({ t: '¿Algo más?', f: () => { E.valija = true; G.revelar('valija'); return 'En la playa de contenedores del depósito hay una valija de un contrabandista. Yo no voy ni loco. Vos sí, tenés pinta de loco.'; } });
        fin(); break;
      }
      linea = E.pago ? 'Ya pagaste, pasá. Hoy.' : 'Epa, epa. Peaje, loco. Cuarenta pesos o te vacío los bolsillos yo.';
      if (E.pago === G.dia) { fin('Me voy.'); break; }
      op.push({ t: 'Pagar el peaje ($40)', no: G.pesos() < 40, f: () => { G.gastar(40); E.pago = G.dia; n.apunta = 0.2; return 'Así me gusta. Un consejo de regalo: en el Hacha hay uno encerrado. No abras la puerta del fondo.'; } });
      if (R.mates > 0) op.push({ t: 'Tomá un mate y hablamos (−1 🧉)', f: () => { R.mates--; E.estado = 'amigo'; n.apunta = 0; E.rep += 2; return '…¿Un mate? Hace semanas que nadie me convida nada. Ta. Sos de los buenos. Si precisás algo, tengo cosas.'; } });
      op.push({ t: 'Ni en pedo', f: () => {
        if (Math.random() < 0.45) { E.pago = G.dia; n.apunta = 0.1; return 'Uh, qué carácter. Ta, pasá. Pero no te acostumbres.'; }
        G.disparoNpc(n, 16); E.estado = 'huyo'; E.dHuyo = G.dia; return '¡Tomá! ¡Y agradecé que fue en la pata!';
      } });
      break;
    }
    // ================= v14 · el Puerto =================
    case 'gallego': { // el único bar abierto: acá la plata todavía vale. Robarle tiene precio: el Tano se entera
      const P = G.P;
      if (E.estado === 'robado') { linea = uno(['Fuera de mi bar, sinvergüenza. Ya le conté al Tano lo que sos.', 'No te sirvo ni agua. Andá a pedirle al Rulo.']); fin('Me voy.'); break; }
      linea = P.asador === 'muerto' ? uno(['¡El que bajó al Rulo! Pasá, hombre, que acá sos de la casa.', 'Todavía no lo creo. El Mercado en silencio… da hasta pena.'])
        : G.noche ? 'Pasá, pasá y trabá. De noche los del Mercado salen a dar vueltas. Y ese… ese no duerme nunca.'
        : E.charlas ? uno(['¿Qué te sirvo?', 'Mientras haya café, hay bar. Así de simple.']) : 'Bienvenido al único bar abierto del Puerto. Manolo, para servirle. Acá se paga, ¿eh? Para mí la plata todavía vale: algún día esto se termina.';
      op.push({ t: 'Café con caña: +35 ❤', nota: '$15', no: G.pesos() < 15, f: () => { G.gastar(15); G.curar(35); return 'Café de verdad, del que guardé. Y la caña es de Paysandú. Así se aguanta cualquier cosa.'; } });
      op.push({ t: 'Nafta del grupo electrógeno (moto)', nota: '$30', no: G.pesos() < 30 || !G.tieneMoto(), f: () => { G.gastar(30); G.darNafta(60); return 'Media lata. Si es para la moto del Pocho, no la aceleres en el Mercado, que el ruido lo despierta.'; } });
      op.push({ t: 'Cartuchos y balas', nota: '$50', no: G.pesos() < 50, f: () => { G.gastar(50); G.darBalas(3); return 'Eran del sereno de la Aduana. Él ya no los precisa, pobre.'; } });
      if (!E.rulo) op.push({ t: '¿Qué pasó en el Mercado?', f: () => { E.rulo = true; G.revelar('asador'); return 'El Rulo, el parrillero del Palenquito. Grande como un ropero, y ahora… peor. Lo vi por la ventana. Escuchá: cuando levanta la cuchilla, salí de costado, no para atrás. Cuando junta brasas, mirá el piso, que se ve dónde caen. Y si lo apurás, prende las parrillas: no te quedes contra los puestos. La llave de la lancha del Tano la tiene colgada del delantal.'; } });
      if (P.asador === 'muerto' && !E.ronda) op.push({ t: '🍷 La ronda de la casa', f: () => { E.ronda = true; E.rep += 2; G.curar(200); G.darLanz('molotov', 2); return 'Por el Rulo, que en paz descanse, y por vos. Llevate dos de estas: son de orujo y arden lindo.'; } });
      if (P.conoce && !E.lancha) op.push({ t: '¿Te venís en la lancha del Tano?', f: () => { if (E.rep >= 2 || P.asador === 'muerto') { E.lancha = true; G.anotar('gallego'); return 'Cuarenta años detrás de esta barra… Ta. Si el Tano zarpa, cierro y voy. Avisame.'; } return 'Yo no me voy, hombre. ¿Quién atiende el bar? Hacete cliente y lo hablamos.'; } });
      op.push({ t: 'Dame la recaudación', f: () => {
        E.estado = 'robado'; E.rep = -5; P.robo = true;
        if (G.armaGrande()) { G.darPlata(90); return 'Tomá, tomá… (le tiemblan las manos) Noventa pesos. El Tano se va a enterar de esto, que es mi compadre.'; }
        G.curar(-12); return '¿Con eso me venís a asaltar? (te parte una botella en el hombro) ¡Fuera de mi bar!';
      } });
      fin(); break;
    }
    case 'rosa': { // la abuela: busca al nieto, y lo que le digas cambia quién sube a la lancha
      const P = G.P;
      if (!E.estado) {
        linea = 'Ay, gracias a Dios, una cara viva. Mi nieto Facundo trabaja de estibador en la terminal. El martes salió a trabajar y no volvió. Su padre decía que en la terminal hay una garita… ¿Me lo buscás? Tengo el chaleco salvavidas de mi finado, te lo doy.';
        op.push({ t: '📜 Lo voy a buscar', f: () => { E.estado = 'buscando'; G.revelar('garita'); G.aviso('Misión: buscar a Facundo (la garita de la terminal)'); return 'Que Dios te acompañe. Pasando la grúa, el portón de alambre. Decile que la abuela lo espera.'; } });
        fin('Ahora no puedo.'); break;
      }
      if (E.estado === 'buscando') {
        if (P.facu === 'muerto' && P.casco) {
          linea = '¿Lo encontraste? Tenés cara de… Decime. Decime la verdad.';
          op.push({ t: 'Decirle la verdad (darle el casco)', f: () => { E.estado = 'verdad'; P.casco = false; E.rep += 2; G.blindaje(60); G.anotar('rosa'); return '(Abraza el casco amarillo un rato largo.) Gracias por no dejarlo así. Tomá el chaleco. Ya no me queda nada acá: si el Tano zarpa, me voy con ustedes.'; } });
          op.push({ t: 'Mentirle: «se fue en un barco»', f: () => { E.estado = 'mentira'; P.casco = false; G.darPlata(60); return '¿En un barco? ¡Ese gurí! Siempre quiso conocer Buenos Aires… Tomá, para vos. Yo me quedo: cuando vuelva, tiene que encontrarme acá.'; } });
          break;
        }
        linea = uno(['¿Y? ¿Alguna noticia de Facundo?', 'La garita de la terminal, m\'hijo. Pasando la grúa.']); fin('Sigo buscando.'); break;
      }
      if (E.estado === 'conFacu') {
        linea = P.facu === 'conRosa' ? uno(['Está con fiebre, pero está acá. Gracias, gracias.', 'Lo tengo en la trastienda. No lo dejo solo ni un minuto.']) : '…';
        if (!E.chaleco) op.push({ t: 'El chaleco que me prometió', f: () => { E.chaleco = true; G.blindaje(60); return 'Tomá. Era de mi finado. Y si el Tano tiene lugar… nos vamos los dos.'; } });
        if (!E.verdad) op.push({ t: 'Decirle que lo mordieron', f: () => { E.verdad = true; return 'Ya sé. ¿Te pensás que soy ciega? Pero es mi nieto. Si llega la noche… ya veré. Vos andá tranquilo.'; } });
        fin(); break;
      }
      if (E.estado === 'verdad') { linea = uno(['Tengo el bolso listo. Cuando el Tano diga.', 'Facundo hubiera querido que me vaya. Eso me digo.']); fin(); break; }
      linea = uno(['Lo espero acá. Ese gurí siempre vuelve.', '¿Viste algún barco? Facundo se fue en uno, ¿sabías?']); fin(); break;
    }
    case 'facundo': { // el nieto, mordido, escondido detrás de la garita: no hay buena opción, hay la tuya
      const P = G.P;
      if (P.facu === 'conRosa') { linea = G.noche ? '(Tiembla, con los ojos cerrados.) Andá… andá con ella. No me dejes solo con ella.' : uno(['La abuela me hizo caldo. Hacía años que no… gracias.', 'Si el Tano sale, que sea antes de la noche. Por las dudas.']); fin(); break; }
      linea = E.charlas ? 'Seguís acá… Me arde todo. Decidite, por favor.' : 'No… no te acerques mucho. Me mordió uno en el contenedor azul. ¿Mi abuela? ¿Está viva? ¿La viste?';
      op.push({ t: 'Te llevo con tu abuela', f: () => { P.facu = 'conRosa'; P.facuDia = G.dia; G.moverGente('facundo'); const Ro = G.R.gente && G.R.gente.rosa; if (Ro) Ro.estado = 'conFacu'; E.rep += 1; G.anotar('rosa'); G.anotar('facundo'); G.aviso('Facundo se va con Doña Rosa, a la pescadería'); return 'Gracias… Pero escuchá: si me pongo raro, que ella no esté cerca. Prometémelo.'; } });
      op.push({ t: 'No hay cura. Lo siento.', f: () => { P.facu = 'muerto'; P.casco = true; G.ocultarGente('facundo'); G.mensaje('Facundo cerró los ojos', 'Te llevás su casco amarillo, para la abuela'); return 'fin'; } });
      fin('Aguantá, ya vuelvo.'); break;
    }
    case 'tano': { // el patrón de la OLIVIA: la llave la tiene el Asador; la nafta, en un contenedor de la terminal
      const P = G.P;
      if (P.robo && !E.perdon) {
        linea = 'El Gallego me contó lo que le hiciste. Al compadre de uno no se le roba. A vos no te llevo ni a remo.';
        op.push({ t: 'Pagarle al Gallego por mí ($100)', no: G.pesos() < 100, f: () => { G.gastar(100); E.perdon = true; return 'Hmm. Cien. Se los llevo yo. Pero te tengo el ojo encima, ¿eh?'; } });
        if (G.armaGrande()) op.push({ t: 'Encañonarlo', f: () => { E.perdon = true; E.rep = -5; P.solo = true; return 'Ta, ta. Bajá eso. La lancha es tuya si tenés la llave y la nafta… pero yo no subo con vos, y nadie más tampoco.'; } });
        fin('Me voy.'); break;
      }
      const listo = P.llave && P.bidon;
      linea = listo ? '¡Esa es mi llave! Y nafta… La OLIVIA está lista. Entran tres más, apretados. ¿A quién llevamos?'
        : G.noche ? 'De noche me subo al faro y cuento finados. Hoy van muchos.'
        : E.charlas ? uno(['¿Conseguiste algo?', 'La OLIVIA no se va a ir sola.']) : 'Tano Ferreyra, patrón de la OLIVIA. Flota, pero sin llave y sin nafta es un banco de plaza. Y yo con la rodilla así no llego ni al Mercado.';
      if (!P.conoce) op.push({ t: '¿Cómo salimos de acá?', f: () => { P.conoce = true; G.revelar('lancha'); return 'En lancha, a Colonia: el río está limpio, los finados no nadan. Precisamos dos cosas. La llave la tenía el Rulo, el parrillero del Mercado… ahora le dicen el Asador. Y nafta: un bidón de veinte litros, en la terminal, en un contenedor azul que quedó abierto. Con eso, salimos.'; } });
      if (P.conoce && !listo) op.push({ t: '¿Qué falta?', f: () => (P.llave ? '✓ La llave. ' : '✗ La llave (el Asador, en el Mercado). ') + (P.bidon ? '✓ La nafta.' : '✗ El bidón de nafta (contenedor azul de la terminal).') });
      if (listo && !P.solo) {
        const cand = G.candidatos();
        for (const c of cand) { const va = P.pasajeros.includes(c.id); op.push({ t: (va ? '✓ ' : '+ ') + c.nombre, nota: va ? 'va' : (P.pasajeros.length >= 3 ? 'lleno' : ''), no: !va && P.pasajeros.length >= 3, f: () => { if (va) P.pasajeros.splice(P.pasajeros.indexOf(c.id), 1); else P.pasajeros.push(c.id); return va ? c.nombre + ' se queda en el muelle.' : c.nombre + ' sube. ' + (3 - P.pasajeros.length) + ' lugar' + (3 - P.pasajeros.length === 1 ? '' : 'es') + ' más.'; } }); }
        if (!cand.length) op.push({ t: '¿Y los demás?', f: () => 'No hay nadie más que quiera venir. Hablá con la gente: el Gallego, Doña Rosa, los vecinos de tu refugio.' });
      }
      if (listo) op.push({ t: '🚤 ¡Zarpamos!', f: () => { G.zarpar(); return 'fin'; } });
      fin(); break;
    }
  }
  return { linea, opciones: op };
}
