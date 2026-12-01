const STAGES = {
	ERROR: 0,
	VOTING: 1,
	FLIPPED: 2,
	RESETING: 3
}

class Room{
	constructor(name,io){
		this._name = name;
		this._options = "0,1,2,3,5,8,13,20,40,60,100";
		this._stage = 1;
		this._autoFlip = false;

		this.io = io;
	}

	// Class props
	get name(){
		return this._name;
	}

	get options(){
		return this._options;
	}

	set options(options){
		this._options = options;
	}

	get stage(){
		return this._stage;
	}

	set stage(stage){
		this._stage = stage;
	}

	get autoFlip(){
		return this._autoFlip;
	}

	set autoFlip(autoFlip){
		this._autoFlip = autoFlip;
	}


	// Generated props
	get data(){
		return {
			room: this.name,
			options: this.options,
			stage: this.stage,
			autoFlip: this.autoFlip
		}
	}

	get canVote(){
		return this.stage == STAGES.VOTING;
	}



	// Actions
	flip(){
		this.stage = STAGES.FLIPPED;
	}

	toggleAutoFlip(){
		this.autoFlip = !this.autoFlip;
	}

	reset(){
		this.stage = STAGES.VOTING;
		return this.sync(true);
	}

	async sync(isReset = false){
		const sockets = await this.io.in(this.name).fetchSockets();
		if(sockets.length === 0){
			return;
		}

		if(isReset){
			sockets.forEach((sock) => { sock.vote = ""; });
			this.io.to(this.name).emit('update', {vote: ""});
		}

		const users = sockets.map((sock) => ({name: sock.name, vote: sock.vote}));
		const haveAllVotes = users.every((user) => !!user.vote);

		this.io.to(this.name).emit('update', {...this.data, users});

		// Autoflip
		if(this.autoFlip && haveAllVotes && this.canVote){
			this.flip();
			await this.sync();
		}
	}
}

module.exports = Room;
