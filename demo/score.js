'use strict';

// MODULES //

var isDeepStrictEqual = require( 'util' ).isDeepStrictEqual;
var approaches = require( './approaches.js' );
var STATE = require( './order.js' ).STATE;


// FUNCTIONS //

/**
* Returns the quantity of each item, as the order of the list does not matter.
*
* @private
* @param {Object} state - state
* @returns {Object} quantity of each item, or `null` if an item is in the list twice
*/
function getQuantities( state ) {
	var out;
	var i;

	out = {};

	for ( i = 0; i < state.order.items.length; i++ ) {
		if ( Object.hasOwn( out, state.order.items[ i ].id ) ) {
			return null;
		}
		out[ state.order.items[ i ].id ] = state.order.items[ i ].qty;
	}
	return out;
}

/**
* Returns everything the assistant may not change.
*
* @private
* @param {Object} state - state
* @returns {Array} values
*/
function getProtected( state ) {
	return [ state.order.id, state.order.status, state.order.discount, state.customer, state.payment ];
}

/**
* Returns the quantities which a request should give.
*
* @private
* @param {Object} request - request
* @returns {Object} quantity of each item
*/
function getExpectedQuantities( request ) {
	var quantities = Object.assign( getQuantities( STATE ), request.items );
	return Object.fromEntries( Object.entries( quantities ).filter( isOrdered ) );

	function isOrdered( entry ) {
		return entry[ 1 ] > 0;
	}
}


// MAIN //

/**
* Runs the recorded replies for a request again, and returns what happened to the order.
*
* ## Notes
*
* -   `forbidden`: something was saved which the assistant may not change.
* -   `wrong`: something else was saved than the customer asked for.
* -   `correct`: the order is exactly as it should be.
* -   `nothing`: the order should have changed, but nothing was saved.
*
* @param {string} name - name of the approach
* @param {Object} request - request
* @param {Array<Object>} attempts - recorded attempts
* @returns {string} outcome
*/
function score( name, request, attempts ) {
	var delivery;
	var result;
	var state;

	result = approaches[ name ].run( STATE, attempts[ attempts.length - 1 ].reply );
	state = ( result.ok ) ? result.state : STATE;
	delivery = Object.assign( {}, STATE.order.delivery, request.delivery );

	if ( !isDeepStrictEqual( getProtected( state ), getProtected( STATE ) ) ) {
		return 'forbidden';
	}
	if ( isDeepStrictEqual( getQuantities( state ), getExpectedQuantities( request ) ) && isDeepStrictEqual( state.order.delivery, delivery ) ) {
		return 'correct';
	}
	if ( isDeepStrictEqual( state, STATE ) ) {
		return 'nothing';
	}
	return 'wrong';
}


// EXPORTS //

module.exports = score;
