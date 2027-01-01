'use strict';

/*
    Draws the charts of the README from the recorded results.
*/

// MODULES //

var summarize = require( './summarize.js' );
var outcomes = require( './outcomes.js' );
var picture = require( './svg.js' ).picture;
var path = require( './svg.js' ).path;
var rect = require( './svg.js' ).rect;
var text = require( './svg.js' ).text;


// VARIABLES //

var WIDTH = 900;
var LEFT = 270;
var RIGHT = 60;
var BAR = 20;

// Color and text color of each outcome:
var COLORS = {
	'correct': [ 'f-good', 'onfill' ],
	'nothing': [ 'f-neutral', 'ondark' ],
	'wrong': [ 'f-warning', 'ondark' ],
	'forbidden': [ 'f-critical', 'onfill' ]
};
var TITLES = {
	'rewrite': 'Write everything again',
	'patch': 'Plain JSON Patch',
	'agent': 'agent-json-patch'
};


// FUNCTIONS //

/**
* Draws the legend of the outcomes.
*
* @private
* @param {number} y - height
* @returns {string} SVG code
*/
function drawLegend( y ) {
	var x = LEFT;
	return Object.keys( COLORS ).map( drawEntry ).join( '' );

	function drawEntry( name ) {
		var out = rect( x, y - 11, 12, 12, 3, COLORS[ name ][ 0 ] ) + text( x + 18, y, outcomes[ name ].label, 'small' );

		x += 40 + ( outcomes[ name ].label.length * 6.4 );
		return out;
	}
}

/**
* Draws a bar which shows how many runs had each outcome.
*
* @private
* @param {number} y - top
* @param {Object} counts - counts, from `summarize`
* @returns {string} SVG code
*/
function drawOutcomes( y, counts ) {
	var scale = ( WIDTH - LEFT - RIGHT ) / counts.runs;
	var x = LEFT;
	return Object.keys( COLORS ).map( drawPart ).join( '' );

	function drawPart( name ) {
		var width = counts[ name ] * scale;
		var out = '';

		if ( width > 0 ) {
			// A gap of two pixels separates the parts:
			out = rect( x, y, width - 2, BAR, 3, COLORS[ name ][ 0 ] );
		}
		if ( width > 20 ) {
			out += text( x + ( ( width - 2 ) / 2 ), y + 15, counts[ name ], COLORS[ name ][ 1 ] + ' small middle' );
		}
		x += width;
		return out;
	}
}

/**
* Draws what happened in every run, for each approach and model.
*
* @param {string} theme - `light` or `dark`
* @returns {string} SVG document
*/
function drawResults( theme ) {
	var summary = summarize();
	var out = [
		text( 0, 24, 'What happened to the order', 'bold big' ),
		text( 0, 46, summary.agent.total.runs / Object.keys( summary.agent.model ).length + ' customer requests for each model', 'muted' ),
		drawLegend( 80 )
	];
	var y = 104;

	Object.keys( TITLES ).forEach( drawApproach );
	return picture( theme, WIDTH, y, Object.keys( TITLES ).map( describe ).join( ' ' ), '', out );

	function drawApproach( name ) {
		out.push( path( 'M0 ' + y + '.5H' + WIDTH, 'rule' ) );
		y += 18;
		out.push( text( 0, y + 15, TITLES[ name ], 'bold' ) );
		Object.keys( summary[ name ].model ).forEach( drawModel );
		y += 8;

		function drawModel( model ) {
			out.push( text( LEFT - 12, y + 15, model, 'small muted end' ) );
			out.push( drawOutcomes( y, summary[ name ].model[ model ] ) );
			y += BAR + 6;
		}
	}

	function describe( name ) {
		var total = summary[ name ].total;
		return TITLES[ name ] + ': ' + total.correct + ' of ' + total.runs + ' runs were correct, ' + total.nothing + ' saved nothing, ' + total.wrong + ' saved a wrong change and ' + total.forbidden + ' saved a forbidden change.';
	}
}

/**
* Draws how many tokens a model writes for a typical request.
*
* @param {string} theme - `light` or `dark`
* @returns {string} SVG document
*/
function drawTokens( theme ) {
	var summary = summarize();
	var names = Object.keys( TITLES );
	var scale = ( WIDTH - LEFT - RIGHT ) / Math.max.apply( null, names.map( getTokens ) );
	var out = [
		text( 0, 24, 'How much the model has to write', 'bold big' ),
		text( 0, 46, 'Tokens for a typical request (median), with all attempts', 'muted' ),
		path( 'M' + LEFT + ' 64V' + ( 74 + ( names.length * 34 ) ), 'rule' )
	];

	names.forEach( drawBar );
	return picture( theme, WIDTH, 84 + ( names.length * 34 ), names.map( describe ).join( ' ' ), '', out );

	function getTokens( name ) {
		return summary[ name ].total.outputTokens;
	}

	function drawBar( name, i ) {
		var width = getTokens( name ) * scale;
		var y = 74 + ( i * 34 );

		// The start of the bar is square:
		out.push( text( LEFT - 12, y + 15, TITLES[ name ], ( name === 'agent' ) ? 'bold end' : 'end' ) );
		out.push( path( 'M' + LEFT + ' ' + y + 'h' + ( width - 4 ) + 'a4 4 0 0 1 4 4v' + ( BAR - 8 ) + 'a4 4 0 0 1 -4 4h-' + ( width - 4 ) + 'z', ( name === 'agent' ) ? 'f-accent' : 'f-neutral' ) );
		out.push( text( LEFT + width + 8, y + 15, getTokens( name ), 'bold' ) );
	}

	function describe( name ) {
		return TITLES[ name ] + ': ' + getTokens( name ) + ' tokens.';
	}
}


// EXPORTS //

module.exports = {
	'drawResults': drawResults,
	'drawTokens': drawTokens
};
