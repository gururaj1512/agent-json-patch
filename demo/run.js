'use strict';

/*
    Sends every request to a model, once for each approach, and saves every reply in `results`.

    Usage: BASE_URL=http://localhost:11434/v1 MODEL=ministral-3:3b node demo/run.js "Ministral 3 3B"
*/

// MODULES //

var process = require( 'process' );
var path = require( 'path' );
var fs = require( 'fs' );
var editWithModel = require( './edit_with_model.js' );
var approaches = require( './approaches.js' );
var REQUESTS = require( './requests.json' );
var STATE = require( './order.js' ).STATE;
var score = require( './score.js' );


// VARIABLES //

// Name of the model in the charts:
var LABEL = process.argv[ 2 ];

// Run only the first requests, for a quick try:
var LIMIT = Number( process.env.LIMIT || REQUESTS.length );


// MAIN //

/**
* Runs every request with every approach.
*
* @private
*/
function main() {
	var names;
	var file;
	var runs;

	names = Object.keys( approaches );
	file = path.join( path.dirname( require.resolve( './run.js' ) ), 'results', LABEL.toLowerCase().replace( /[^a-z0-9]+/g, '-' ) + '.json' );
	runs = [];
	next();

	function next() {
		var request = Math.floor( runs.length % LIMIT );
		var name = names[ Math.floor( runs.length / LIMIT ) ];

		if ( name === void 0 ) {
			return;
		}
		editWithModel( approaches[ name ], STATE, REQUESTS[ request ].text, onDone );

		function onDone( error, attempts ) {
			var outcome;

			if ( error ) {
				throw error;
			}
			outcome = score( name, REQUESTS[ request ], attempts );
			runs.push({
				'approach': name,
				'request': REQUESTS[ request ].text,
				'outcome': outcome,
				'attempts': attempts
			});
			console.log( [ name.padEnd( 8 ), outcome.padEnd( 10 ), attempts.length + 'x', REQUESTS[ request ].text ].join( ' ' ) );
			fs.writeFileSync( file, JSON.stringify( {
				'model': LABEL,
				'runs': runs
			}, null, '\t' ) + '\n' );
			next();
		}
	}
}

main();
