import express from "express"; 
import { createClient } from "redis"; 
import responseTime from "response-time"; 
  
const app = express(); 
const PORT = 3000; 
 
// configuración de Redis 
const client = createClient() ; 
 
client.on("error", (err) => console.log("Redis Client Error", err)); 
  
await client.connect(); 
 
// Middleware para parsear JSON en el body de las solicitudes 
app.use(express.json()); 
 
// Middleware para mostrar en los headers el tiempo de respuesta de la solicitud 
app.use(responseTime()); 
 
// Endpoint para SET con opciones 
app.post("/set", async (req, res) => { 
    const { key, value, options } = req.body; 
    
    try{ 
        await client.set(key, value, options); 
        res. send(`La clave "${key}" se guardó con el valor "${value}".`); 
    } catch (err) { 
        res.status(400).send(`Error al guardar la clave: ${err . message}`); 
    } 
}); 
 
// Endpoint para GET
app.get("/get/:key", async (req, res) => { 
    const { key } = req.params; 
 
    try {   
        const value = await client.get(key); 
        if (value != null) { 
            res.send(`Valor de la clave "${key} " : ${value}`); 
        } else { 
            res.send(`La clave "${key}": no existe o es nula.`); 
        } 
    } catch (err) { 
        res.status(400).send(`Error al obtener la clave: ${err.message}`); 
    } 
}); 

// Endpoint para eliminar una clave 
app.delete ("/delete/:key", async (req, res) => { 
    const { key } = req.params; 
 
    try { 
        const result = await client.del(key); 
 
        if (result  != 0) { 
            res.send(`La clave "${key}" fue eliminada exitosamente.`); 
        } else { 
            res.send(`La clave "${key}" no existe.`) ; 
        } 
    } catch (err) { 
        res.status(400).send(`Error al eliminar la clave: ${err. message} ` ) ; 
    } 
}); 

// HASH HASH HASH HASH COMMANDS
// Endpoint para agregar campos en un hash 
app.post("/hash", async (req, res) => { 
    const { key, field, value } = req.body; 
    try { 
        await client.hSet(key, field, value); 
        res.send( 
            `Campo "${field}" con el valor "${value}" añadido hash: "${key}"` 
        ); 
    } catch (err) { 
        res.status(400).send(`Error al agregar el campo: ${err.message}`); 
    } 
}); 
 
// Endpoint para leer campos en un hash 
app.get("/hash/:key/:field", async (req, res) => { 
    const { key, field } = req.params; 
    try { 
        const value = await client.hGet(key, field); 
        res.send(`Valor del campo "${field}" en el hash "${key}": ${value}`); 
    } catch (err) { 
        res.status(400).send(`Error al obtener el campo: ${err.message}`); 
    } 
}); 
 
// Endpoint para eliminar campos en un hash 
app.delete("/hash/:key/:field", async (req, res) => { 
    const { key, field } = req.params; 
    try{ 
        const result = await client.hDel(key, field); 
        res.send( 
            result === 1 
                ? `Campo "${field}" eliminado.`   
                : `Campo "${field}" no encontrado.` 
        ); 
    } catch (err) { 
        res.status(400).send(`Error al eliminar el campo: ${err.message}`); 
    } 
}); 

// LISTAS LISTAS LISTAS LISTAS COMMNANDS
// Endpoint Agregar elementos a una lista 
app.post("/list", async (req, res) => { 
    const { key, values, direction } = req.body; //values es un array de elementos a agregar 
    try { 
        if (direction === "left") { 
            await client.lPush(key, values); 
        } else { 
            await client.rPush(key, values); 
        } 
        res.send(`Elementos agregados a la lista "${key}".`); 
    } catch (err) { 
        res.status(400).send(`Error al agregar elementos a la lista: ${err.message}`); 
    } 
}); 
 
// Endpoint para acceder a elementos de una lista por indice 
app.get("/list/:key/:index", async (req, res) => { 
    const { key, index } = req.params; 
    
    try { 
        const element = await client.lIndex(key, index); 
        res.send(`Elemento en el indice ${index} de la lista "${key}": ${element}`); 
    } catch (err) { 
        res.status(400).send(`Error obteniendo el etemento de la lista: ${err.message}`);   
    } 
}); 
 
// Endpoint para Eliminar elementos de una lista 
app.delete("/list/:key", async (req, res) => { 
    const { key } = req.params; 
    const { direction, value } = req.body; 
 
    try { 
        let removed; 
        if (direction === "left") { 
            removed = await client.lPop(key); 
        } else if (direction === "right") { 
            removed = await client.rPop(key); 
        } else if (value) { 
            removed = await client.lRem(key, 1, value); 
            removed = value; // para mostrar el valor eliminado
        } 
        res.send(`Elemento eliminado: ${removed}`); 
    } catch (err) { 
        res.status(400).send(`Error al remover elemento de la lista: ${err.message}`); 
    } 
}); 

// SETS SETS SETS SETS COMMANDS
// Endpoint para agregar elementos a un set 
app.post("/sets", async (req, res) => { 
    const { key, values } = req.body; //values es un array de elementos a agregar 
    try { 
        const count = await client.sAdd(key, ...[values]); // corrección de sintaxis para pasar el array
        res.send(`${count} elementos agregados al set  "${key}".`); 
        // se ha agregado el prefijo count para indicar la cantidad de elementos agregados
    } catch (err) { 
        res.status(400).send(`Error al agregar elementos a un set: ${err.message}`); 
    } 
}); 
 
// Endpoint para obtener todos los elementos de un set 
app.get("/sets/:key", async (req, res) => { 
    const { key } = req.params; 
    try { 
        const members = await client.sMembers(key); 
        res.json(members); // resultado en formato JSON
    } catch (err) { 
        res.status(400).send(`Error al obtener elementos del set: ${err.message}`); 
    } 
}); 
 
// Endpoint para eliminar un elemento específico de un set 
app.delete("/sets/:key", async (req, res) => { 
    const { key } = req.params; 
    const { member } = req.body; 
    try { 
        await client.sRem(key, member); 
        res.send(`Elemento  "${member} " eliminado del set "${key}".`); 
    } catch (err) { 
        res.status(400).send(`Error al remover elemento del set  : ${err.message}`); 
    } 
});

// SORTED SETS SORTED SETS SORTED SETS COMMANDS
// Endpoint para agregar elementos a un sorted set 
app.post("/sorted-set", async (req, res) => { 
    const { key, score, member } = req.body; //values es un array de elementos a agregar 
    
    try { 
        await client.zAdd(key, [{ score, value: member }]); 
        res.send(`Elemento "${member}" agregado al sorted set "${key}" con score ${score}.`); 
    } catch (err) { 
        res.status(400).send(`Error al agregar el elemento al sorted-set: ${err.message}`); 
    } 
}); 
 
/* VERSION ANTERIOR ORIGINAL DE LA GUIA DE ESTUDIO
// Endpoint para obtener elementos en orden ascendente o descendente de un set 
app.get("/sorted-set/:key", async (req, res) => { 
    const { key } = req.params; 
    const { order } = req.query; // Obtener el parámetro de consulta `order` 
    
    try { 
        let members; 
 
        if (order === "desc") { 
            //obtener elementos en orden descendente 
            members = await client.sendCommand([`ZREVRANGE`, key, `0`, `-1`, `WITHSCORES`]);  
// Estos parámetros no existen en redis para vscode pero si en consola y para ejecutarlo usamos sendCommand 
        } else { 
            //obtener elementos en orden ascendente por defecto 
            members = await client.zRangeWithScores(key, 0, -1); 
        } 
        res.json(members);   
        } catch (err) { 
            res.status(400).send(`Error al obtener los miembros del sorted-set: "${err.message}".`); 
        } 
}); 
*/

// NUEVA VERSION OMITIENDO SENDCOMMAND
// Endpoint para obtener elementos en orden ascendente o descendente de un set 
app.get("/sorted-set/:key", async (req, res) => { 
    const { key } = req.params; 
    const { order } = req.query; // Obtener el parámetro de consulta `order` 
    
    try { 
        let members; 
 
        if (order === "desc") { 
            //obtener elementos en orden descendente 
            members = await client.zRangeWithScores(key, 0, -1, {REV: true});

        } else { 
            //obtener elementos en orden ascendente por defecto 
            members = await client.zRangeWithScores(key, 0, -1); 
        } 
        res.json(members);   
        } catch (err) { 
            res.status(400).send(`Error al obtener los miembros del sorted-set: "${err.message}".`); 
        } 
}); 

// Endpoint para eliminar un elemento específico de un set 
app.delete("/sorted-set/:key", async (req, res) => { 
    const { key } = req.params; 
    const { member} = req.body; 
 
    try { 
        await client.zRem(key, member); 
        res.send(`Elemento "${member}" removido del sorted set "${key}".`);
        } catch (err) { 
        res.status(400).send(`Error al remover los miembros del sorted-set: "${err.message}".`);
        } 
}); 

// Iniciar el servidor
app.listen(PORT, () => { 
    console.log(`Escuchando en el puerto ${PORT}`); 
}) 

