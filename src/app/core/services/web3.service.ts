// src/app/core/services/web3.service.ts
import { Injectable } from '@angular/core';
import {BrowserProvider, Contract, JsonRpcSigner} from 'ethers';
import { Wallet } from './wallet';
import { environment } from '../../../environments/environment';
const ELECTION_MANAGER_ADDRESS = environment.electionManagerAddress;

import electionManagerArtifact from '../abi/ElectionManager.json';
const ELECTION_MANAGER_ABI = (electionManagerArtifact as any).abi;

declare global {
  interface Window {
    ethereum?: any;
  }
}

@Injectable({
  providedIn: 'root',
})
export class Web3Service {
  private contract?: Contract;

  constructor(private wallet: Wallet) {}

  private async getSigner(): Promise<JsonRpcSigner> {
    if (!window.ethereum) {
      throw new Error('MetaMask не знайдено у браузері');
    }

    const SEPOLIA_CHAIN_ID_HEX = '0xaa36a7'; // 11155111

    // 1. Попросить MetaMask переключиться на Sepolia
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
    });

    const provider = new BrowserProvider(window.ethereum);
    await provider.send('eth_requestAccounts', []);
    const signer = await provider.getSigner();

    const network = await provider.getNetwork();
    console.log('NETWORK AFTER SWITCH:', network.chainId.toString(), network);

    return signer;
  }



  private async getContract(): Promise<Contract> {
    if (this.contract) return this.contract;

    const signer = await this.getSigner();

    this.contract = new Contract(
      ELECTION_MANAGER_ADDRESS,
      ELECTION_MANAGER_ABI,
      signer,
    );

    return this.contract;
  }

  async connectWallet(): Promise<string> {
    const signer = await this.getSigner();
    const addr = await signer.getAddress();
    this.wallet.connect(addr);
    console.log(addr);
    return addr;
  }

  async commitVote(electionId: number, commitHash: string): Promise<string> {
    const contract = await this.getContract();
    const tx = await contract['commitVote'](electionId, commitHash);
    const receipt = await tx.wait();
    return receipt.hash;
  }

  async revealVote(
    electionId: number,
    candidateId: number,
    saltHex: string,
  ): Promise<string> {
    const contract = await this.getContract();
    const tx = await contract['revealVote'](electionId, candidateId, saltHex);
    const receipt = await tx.wait();
    return receipt.hash;
  }
}
