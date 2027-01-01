'use strict';

/*
    Lets a real model edit the order from the terminal, and shows every step.

    Usage: BASE_URL=http://localhost:11434/v1 MODEL=ministral-3:3b npm run demo -- "Remove the milk and make it 12 eggs."
*/

// MODULES //

var process = require( 'process' );
var editWithModel = require( './edit_with_model.js' );
var approaches = require( './approaches.js' );
var STATE = require( './order.js' ).STATE;


// VARIABLES //

var REQUEST = process.argv.slice( 2 ).join( ' ' ) || 'Remove the milk and make it 12 eggs.';


// FUNCTIONS //

/**
* Prints the items and the delivery of an order.
*
* @private
* @param {string} title - title
* @param {Object} state - state
*/
function printOrder( title, state ) {
	var delivery = state.order.delivery;

	console.log( '\n' + title );
	state.order.items.forEach( printItem );
	console.log( '  Delivery: ' + delivery.day + ', ' + delivery.slot + ( ( delivery.note ) ? ', "' + delivery.note + '"' : '' ) );

	function printItem( item ) {
		console.log( '  ' + String( item.qty ).padStart( 2 ) + ' x ' + item.name );
	}
}

/**
* Prints what the model did.
*
* @private
* @param {(Error|null)} error - error
* @param {Array<Object>} attempts - attempts
* @param {Object} result - result of the last attempt
*/
function onDone( error, attempts, result ) {
	if ( error ) {
		console.error( '\nCould not ask the model: ' + ( error.message || error.code ) );
		process.exitCode = 1;
		return;
	}
	attempts.forEach( printAttempt );

	if ( result.ok ) {
		printOrder( 'New order:', result.state );
	} else {
		console.log( '\nNothing was saved.' );
	}

	function printAttempt( attempt, i ) {
		console.log( '\nAnswer ' + ( i + 1 ) + ' of the model:\n' + attempt.reply );
		console.log( ( attempt.ok ) ? '\nAccepted by agent-json-patch.' : '\nRejected by agent-json-patch:\n' + attempt.feedback );
	}
}


// MAIN //

printOrder( 'Order of the customer:', STATE );
console.log( '\nRequest: ' + REQUEST );
editWithModel( approaches.agent, STATE, REQUEST, onDone );
