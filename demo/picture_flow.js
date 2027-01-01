'use strict';

/*
    Draws how the functions of `agent-json-patch` work together.
*/

// MODULES //

var picture = require( './svg.js' ).picture;
var path = require( './svg.js' ).path;
var rect = require( './svg.js' ).rect;
var text = require( './svg.js' ).text;


// VARIABLES //

var WIDTH = 900;
var HEIGHT = 276;
var BOX = 196;
var GAP = ( WIDTH - 2 - ( 4 * BOX ) ) / 3;
var TOP = 24;
var BOX_HEIGHT = 148;

// Title, code name and description of each step:
var STEPS = [
	[ 'Your data', 'state', 'Everything: the order,', 'the customer and', 'the payment' ],
	[ 'What the model sees', 'createView()', 'Only what you allow,', 'with IDs instead', 'of positions' ],
	[ 'What the model writes', 'JSON Patch', 'A short list of changes,', 'such as', '/items/eggs/qty = 12' ],
	[ 'What gets saved', 'safeApply()', 'Checks permissions and', 'your own rules, then returns', 'new data and an undo patch' ]
];


// FUNCTIONS //

/**
* Draws a step.
*
* @private
* @param {Array<string>} step - texts
* @param {NonNegativeInteger} i - position of the step
* @returns {string} SVG code
*/
function drawStep( step, i ) {
	var x = 1 + ( i * ( BOX + GAP ) );
	var isOurs = step[ 1 ].endsWith( '()' );
	var out;

	out = [
		rect( x, TOP, BOX, BOX_HEIGHT, 10, 'box' ),
		rect( x + 14, TOP + 40, BOX - 28, 26, 6, ( isOurs ) ? 'f-accentwash' : 'f-surface' ),
		text( x + 14, TOP + 27, step[ 0 ], 'bold' ),
		text( x + 24, TOP + 58, step[ 1 ], 'mono' ),
		text( x + 14, TOP + 92, step[ 2 ], 'small muted' ),
		text( x + 14, TOP + 110, step[ 3 ], 'small muted' ),
		text( x + 14, TOP + 128, step[ 4 ], 'small muted' )
	];
	if ( i < STEPS.length - 1 ) {
		out.push( drawArrow( x + BOX + 5, TOP + ( BOX_HEIGHT / 2 ), GAP - 12 ) );
	}
	return out.join( '\n' );
}

/**
* Draws an arrow to the right.
*
* @private
* @param {number} x - start
* @param {number} y - height
* @param {number} length - length
* @returns {string} SVG code
*/
function drawArrow( x, y, length ) {
	return path( 'M' + x + ' ' + y + 'h' + ( length - 6 ), 'arrow' ) + path( 'M' + ( x + length ) + ' ' + y + 'l-8 -4.5v9z', 'tip' );
}


// MAIN //

/**
* Draws the picture.
*
* @param {string} theme - `light` or `dark`
* @returns {string} SVG document
*/
function drawFlow( theme ) {
	var bottom = TOP + BOX_HEIGHT;
	var right = 1 + ( 3 * ( BOX + GAP ) ) + ( BOX / 2 );
	var left = 1 + ( 2 * ( BOX + GAP ) ) + ( BOX / 2 );

	return picture( theme, WIDTH, HEIGHT, 'Your data goes through createView to the model. The model writes a patch. safeApply checks it and returns the new data with an undo patch, or errors which go back to the model.', '', STEPS.map( drawStep ).concat( [

		// The way back to the model:
		path( 'M' + right + ' ' + ( bottom + 4 ) + 'v36h-' + ( right - left ) + 'v-26', 'arrow' ),
		path( 'M' + left + ' ' + ( bottom + 5 ) + 'l-4.5 8h9z', 'tip' ),
		text( ( left + right ) / 2, bottom + 62, 'If something is not allowed or not valid, nothing is saved,', 'small muted middle' ),
		text( ( left + right ) / 2, bottom + 80, 'and the model gets the reason so that it can try again.', 'small muted middle' ),
		text( 1, bottom + 62, 'Your full data stays on your server.', 'small muted' ),
		text( 1, bottom + 80, 'The model only gets the view.', 'small muted' )
	] ) );
}


// EXPORTS //

module.exports = drawFlow;
