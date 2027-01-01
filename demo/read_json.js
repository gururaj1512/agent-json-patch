'use strict';

/**
* Reads the JSON in a reply, also if the model wrote text or a code block around it.
*
* @param {string} reply - reply of the model
* @returns {*} value, or `undefined` if there is no valid JSON
*/
function readJSON( reply ) {
	var match = reply.match( /[[{][\s\S]*[\]}]/ );

	try {
		return JSON.parse( match[ 0 ] );
	} catch {
		return;
	}
}


// EXPORTS //

module.exports = readJSON;
