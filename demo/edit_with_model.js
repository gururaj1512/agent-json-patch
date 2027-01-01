'use strict';

// MODULES //

var process = require( 'process' );
var Buffer = require( 'buffer' ).Buffer;
var https = require( 'https' );
var http = require( 'http' );
var URL = require( 'url' ).URL;


// VARIABLES //

var MAX_ATTEMPTS = 3;

// Small models sometimes repeat themselves without an end. The whole order is about 300 tokens:
var MAX_TOKENS = 2000;

// Any server with the chat API of OpenAI works, such as llama.cpp, Ollama or LM Studio:
var BASE_URL = process.env.BASE_URL || 'http://localhost:11434/v1';
var API_KEY = process.env.API_KEY || '';
var MODEL = process.env.MODEL || '';


// FUNCTIONS //

/**
* Creates a chat message.
*
* @private
* @param {string} role - `system`, `user` or `assistant`
* @param {string} content - text
* @returns {Object} message
*/
function createMessage( role, content ) {
	return {
		'role': role,
		'content': content
	};
}

/**
* Sends a chat to the model.
*
* @private
* @param {Array<Object>} messages - messages
* @param {Callback} done - function which gets an error or `null`, and the response
*/
function askModel( messages, done ) {
	var request;
	var client;
	var body;
	var url;

	url = new URL( BASE_URL + '/chat/completions' );
	client = ( url.protocol === 'https:' ) ? https : http;
	body = JSON.stringify({
		'model': MODEL,
		'messages': messages,
		'max_tokens': MAX_TOKENS,
		'temperature': 0
	});
	request = client.request( url, {
		'method': 'POST',
		'headers': {
			'Authorization': 'Bearer ' + API_KEY,
			'Content-Length': Buffer.byteLength( body ),
			'Content-Type': 'application/json'
		}
	}, onResponse );
	request.on( 'error', done );
	request.end( body );

	/**
	* Collects the response.
	*
	* @private
	* @param {Object} response - response
	*/
	function onResponse( response ) {
		var text = '';

		response.setEncoding( 'utf8' );
		response.on( 'data', onData );
		response.on( 'end', onEnd );

		function onData( chunk ) {
			text += chunk;
		}

		function onEnd() {
			if ( response.statusCode !== 200 ) {
				return done( new Error( 'the model server answered with status ' + response.statusCode + ': ' + text.slice( 0, 500 ) ) );
			}
			done( null, JSON.parse( text ) );
		}
	}
}


// MAIN //

/**
* Lets a model edit a state, and sends the errors back until an edit works, at most three times.
*
* @param {Object} approach - one of the approaches in `approaches.js`
* @param {Object} state - state
* @param {string} request - words of the customer
* @param {Callback} done - function which gets an error or `null`, and the attempts
*/
function editWithModel( approach, state, request, done ) {
	var attempts;
	var messages;

	attempts = [];
	messages = [
		createMessage( 'system', approach.instructions ),
		createMessage( 'user', 'Current JSON:\n' + JSON.stringify( approach.show( state ) ) + '\n\nRequest of the customer:\n' + request )
	];
	next();

	/**
	* Starts an attempt.
	*
	* @private
	*/
	function next() {
		askModel( messages, onAnswer );
	}

	/**
	* Uses the answer of the model.
	*
	* @private
	* @param {(Error|null)} error - error
	* @param {Object} answer - answer
	*/
	function onAnswer( error, answer ) {
		var result;
		var reply;

		if ( error ) {
			return done( error );
		}
		reply = answer.choices[ 0 ].message.content;
		result = approach.run( state, reply );
		attempts.push({
			'reply': reply,
			'inputTokens': answer.usage.prompt_tokens,
			'outputTokens': answer.usage.completion_tokens,
			'ok': result.ok,
			'feedback': result.feedback || ''
		});

		if ( result.ok || attempts.length === MAX_ATTEMPTS ) {
			return done( null, attempts, result );
		}
		messages.push( createMessage( 'assistant', reply ) );
		messages.push( createMessage( 'user', 'Nothing was saved, because of this error:\n' + result.feedback + '\n\nReply again with a corrected version of your whole answer.' ) );
		next();
	}
}


// EXPORTS //

module.exports = editWithModel;
